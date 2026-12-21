/* A small stand-in for the Google Apps Script services that Code.gs uses, so the
   script can be run and tested with Node, without a Google account:

       const { load } = require('./gas_mock');
       const g = load({ fetch: 'ok' });            // 'ok' serves ../../tasks-15-18.json, 'down' fails
       g.get({ mode: 'ping' })                     // -> { ok: true, v: 2 }

   Sheets are kept in memory as rows of cells. Like the real thing, a cell takes what a
   script writes the way it takes typing: a text that looks like a number is stored as a
   number, and a text that looks like a date is stored as a date ("3, 4, 6" is 4 March 2006
   to Google Sheets), unless the cell is formatted as plain text ('@'). An empty cell reads as ''.
   Every text that the script wrote and the sheet turned into a date is noted in `turned`. */
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..', '..');

/* Two or three groups of digits with - / . , or spaces between them, of which one can be a month
   and the next a day in either order: wider than any one locale, so that a risky text is caught
   whatever the sheet's country is. "15-18" is not a date anywhere; "11-14" and "3, 4, 6" are. */
function dateOf(s) {
  const t = s.split(/\s*[-\/.,]\s*|\s+/);
  if (t.length < 2 || t.length > 3 || !t.every(x => /^\d{1,4}$/.test(x))) return null;
  const n = t.map(Number), md = (m, d) => m >= 1 && m <= 12 && d >= 1 && d <= 31;
  if (t.length === 3 && t[0].length === 4) return md(n[1], n[2]) ? new Date(n[0], n[1] - 1, n[2]) : null;
  const y = t.length === 3 ? (n[2] < 100 ? 2000 + n[2] : n[2]) : new Date().getFullYear();
  if (md(n[0], n[1])) return new Date(y, n[0] - 1, n[1]);        /* month first, as a sheet set to the United States reads it */
  if (md(n[1], n[0])) return new Date(y, n[1] - 1, n[0]);
  return null;
}
const looksLikeDate = s => dateOf(s) !== null;
/* -> [what the cell holds, whether a text became a date] */
function cellIn(v, fmt) {
  if (v === undefined || v === null) return ['', false];
  if (typeof v !== 'string' || fmt === '@') return [v, false];
  const s = v.trim();
  if (/^-?\d+(\.\d+)?([eE][+-]?\d+)?$/.test(s)) return [Number(s), false];
  const d = dateOf(s);
  if (d) return [d, true];
  return [v, false];
}

class Sheet {
  constructor(name, env) { this.name = name; this.rows = []; this.notes = {}; this.frozen = [0, 0]; this.formats = []; this.env = env || { inScript: false, turned: [] }; }
  _fmt(r, c) {                                 // the format set last wins
    for (let i = this.formats.length - 1; i >= 0; i--) {
      const f = this.formats[i];
      if (r >= f.r && r < f.r + f.nr && c >= f.c && c < f.c + f.nc) return f.fmt;
    }
    return '';
  }
  getName() { return this.name; }
  _get(r, c) { const row = this.rows[r - 1]; return row && row[c - 1] !== undefined ? row[c - 1] : ''; }
  _set(r, c, v) {
    while (this.rows.length < r) this.rows.push([]);
    const row = this.rows[r - 1];
    while (row.length < c) row.push('');
    const got = cellIn(v, this._fmt(r, c));
    row[c - 1] = got[0];
    if (got[1] && this.env.inScript) this.env.turned.push({ sheet: this.name, row: r, col: c, text: v });
  }
  getLastRow() {
    for (let r = this.rows.length; r >= 1; r--) if (this.rows[r - 1].some(v => v !== '')) return r;
    return 0;
  }
  getLastColumn() {
    let m = 0;
    this.rows.forEach(row => { for (let c = row.length; c >= 1; c--) if (row[c - 1] !== '') { m = Math.max(m, c); break; } });
    return m;
  }
  getRange(a, b, nr, nc) {
    if (typeof a === 'string') {               // 'A2:A500'
      const m = /^([A-Z])(\d+):([A-Z])(\d+)$/.exec(a);
      return new Range(this, +m[2], m[1].charCodeAt(0) - 64, +m[4] - +m[2] + 1, m[3].charCodeAt(0) - m[1].charCodeAt(0) + 1);
    }
    return new Range(this, a, b, nr === undefined ? 1 : nr, nc === undefined ? 1 : nc);
  }
  getDataRange() { return new Range(this, 1, 1, Math.max(this.getLastRow(), 1), Math.max(this.getLastColumn(), 1)); }
  appendRow(arr) { const r = this.getLastRow() + 1; arr.forEach((v, i) => this._set(r, i + 1, v)); return this; }
  deleteRow(r) { this.rows.splice(r - 1, 1); return this; }
  clearContents() { this.rows = []; return this; }
  setFrozenRows(n) { this.frozen[0] = n; return this; }
  setFrozenColumns(n) { this.frozen[1] = n; return this; }
  setColumnWidth(c, w) { (this.widths = this.widths || {})[c] = w; return this; }
  getMaxRows() { return 1000; }
  getMaxColumns() { return Math.max(26, this.getLastColumn()); }
  insertColumnsAfter() { return this; }
}

class Range {
  constructor(sheet, r, c, nr, nc) {
    if (nr < 1 || nc < 1) throw new Error('The number of rows/columns in the range must be at least 1');
    Object.assign(this, { sheet, r, c, nr, nc });
  }
  getSheet() { return this.sheet; }
  getValues() {
    const out = [];
    for (let i = 0; i < this.nr; i++) { const row = []; for (let j = 0; j < this.nc; j++) row.push(this.sheet._get(this.r + i, this.c + j)); out.push(row); }
    return out;
  }
  getValue() { return this.sheet._get(this.r, this.c); }
  setValues(v) {
    if (v.length !== this.nr || v.some(row => row.length !== this.nc)) throw new Error('The data does not match the size of the range');
    v.forEach((row, i) => row.forEach((x, j) => this.sheet._set(this.r + i, this.c + j, x)));
    return this;
  }
  setValue(v) { this.sheet._set(this.r, this.c, v); return this; }
  clearContent() {
    for (let i = 0; i < this.nr; i++) for (let j = 0; j < this.nc; j++) {
      if (this.sheet._get(this.r + i, this.c + j) !== '') this.sheet._set(this.r + i, this.c + j, '');
    }
    return this;
  }
  setNote(t) { this.sheet.notes[this.r + ',' + this.c] = t; return this; }
  getNote() { return this.sheet.notes[this.r + ',' + this.c] || ''; }
  setFontWeight() { return this; }
  setWrap() { return this; }
  setVerticalAlignment() { return this; }
  setDataValidation() { return this; }
  setNumberFormat(fmt) { this.sheet.formats.push({ r: this.r, c: this.c, nr: this.nr, nc: this.nc, fmt }); return this; }
  setBackground() { return this; }
}

function formatDate(d, tz, fmt) {
  const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const p = n => String(n).padStart(2, '0');
  if (fmt === 'yyyy-MM-dd') return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  if (fmt === 'd MMM') return d.getDate() + ' ' + M[d.getMonth()];
  if (fmt === 'M-d') return (d.getMonth() + 1) + '-' + d.getDate();
  if (fmt === 'd-M') return d.getDate() + '-' + (d.getMonth() + 1);
  throw new Error('mock formatDate: unknown format ' + fmt);
}

function load(opts) {
  opts = Object.assign({ fetch: 'ok' }, opts || {});
  const sheets = {}, order = [], cache = {}, log = { toasts: [], menus: [], fetches: [] };
  const env = { inScript: false, turned: [] };         // turned: texts the script wrote that the sheet read as dates
  load.all.push(env);
  const book = {
    getSheetByName: n => sheets[n] || null,
    getSpreadsheetTimeZone: () => 'Asia/Jerusalem',
    insertSheet: n => { sheets[n] = new Sheet(n, env); order.push(n); return sheets[n]; },
    addMenu: (name, items) => { log.menus.push({ name, items }); },
    toast: (msg, title) => { log.toasts.push(msg); }
  };
  const validation = () => { const b = { requireValueInList: () => b, requireValueInRange: () => b, setAllowInvalid: () => b, build: () => ({}) }; return b; };
  const ctx = {
    SpreadsheetApp: { getActive: () => book, newDataValidation: validation },
    ContentService: {
      MimeType: { JSON: 'json', JAVASCRIPT: 'js' },
      createTextOutput: s => ({ text: s, setMimeType(m) { this.mime = m; return this; } })
    },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    CacheService: { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = v; }, remove: k => { delete cache[k]; } }) },
    UrlFetchApp: {
      fetch: url => {
        log.fetches.push(url);
        if (g.fetchMode !== 'ok') throw new Error('You do not have permission to call UrlFetchApp.fetch');
        const file = path.join(ROOT, url.split('/').pop());
        if (!fs.existsSync(file)) return { getResponseCode: () => 404, getContentText: () => 'not found' };
        return { getResponseCode: () => 200, getContentText: () => fs.readFileSync(file, 'utf8') };
      }
    },
    Utilities: { getUuid: () => crypto.randomUUID(), formatDate },
    Session: { getScriptTimeZone: () => 'Asia/Jerusalem' },
    console
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, 'Code.gs'), 'utf8'), ctx, { filename: 'Code.gs' });

  const parse = out => {
    const t = out.text, m = /^[\w.$]+\((.*)\)$/s.exec(t);
    return { json: JSON.parse(m && out.mime === 'js' ? m[1] : t), text: t, mime: out.mime };
  };
  /* what the script itself does (as opposed to the test filling a sheet the way a teacher types) */
  const script = f => { const was = env.inScript; env.inScript = true; try { return f(); } finally { env.inScript = was; } };
  const g = {
    fetchMode: opts.fetch, sheets, order, log, cache, ctx, turned: env.turned,
    raw: params => script(() => parse(vm.runInContext('doGet', ctx)({ parameter: params }))),
    get: params => g.raw(params).json,
    post: body => script(() => parse(vm.runInContext('doPost', ctx)({ postData: { contents: JSON.stringify(body) } })).json),
    run: name => script(() => vm.runInContext(name, ctx)()),
    edit: name => script(() => vm.runInContext('onEdit', ctx)({ range: { getSheet: () => sheets[name] } })),
    sheet: name => sheets[name],
    rows: name => (sheets[name] ? sheets[name].getDataRange().getValues() : null),
    make: (name, rows) => { const sh = book.insertSheet(name); rows.forEach(r => sh.appendRow(r)); return sh; },
    clearCache: () => { Object.keys(cache).forEach(k => delete cache[k]); }
  };
  return g;
}

load.all = [];                                  // one entry per loaded script, for a check over all of them

module.exports = { load, Sheet, looksLikeDate };
