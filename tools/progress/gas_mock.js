/* A small stand-in for the Google Apps Script services that Code.gs uses, so the
   script can be run and tested with Node, without a Google account:

       const { load } = require('./gas_mock');
       const g = load({ fetch: 'ok' });            // 'ok' serves ../../tasks-15-18.json, 'down' fails
       g.get({ mode: 'ping' })                     // -> { ok: true, v: 2 }

   Sheets are kept in memory as rows of cells. Like the real thing, a text that looks
   like a number is stored as a number, and an empty cell reads as ''. */
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..', '..');

function cellIn(v) {
  if (typeof v === 'string' && /^-?\d+(\.\d+)?$/.test(v.trim())) return Number(v);
  return v === undefined || v === null ? '' : v;
}

class Sheet {
  constructor(name) { this.name = name; this.rows = []; this.notes = {}; this.frozen = [0, 0]; }
  getName() { return this.name; }
  _get(r, c) { const row = this.rows[r - 1]; return row && row[c - 1] !== undefined ? row[c - 1] : ''; }
  _set(r, c, v) {
    while (this.rows.length < r) this.rows.push([]);
    const row = this.rows[r - 1];
    while (row.length < c) row.push('');
    row[c - 1] = cellIn(v);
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
  setNumberFormat() { return this; }
  setBackground() { return this; }
}

function formatDate(d, tz, fmt) {
  const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const p = n => String(n).padStart(2, '0');
  if (fmt === 'yyyy-MM-dd') return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  if (fmt === 'd MMM') return d.getDate() + ' ' + M[d.getMonth()];
  throw new Error('mock formatDate: unknown format ' + fmt);
}

function load(opts) {
  opts = Object.assign({ fetch: 'ok' }, opts || {});
  const sheets = {}, order = [], cache = {}, log = { toasts: [], menus: [], fetches: [] };
  const book = {
    getSheetByName: n => sheets[n] || null,
    insertSheet: n => { sheets[n] = new Sheet(n); order.push(n); return sheets[n]; },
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
  const g = {
    fetchMode: opts.fetch, sheets, log, cache, ctx,
    raw: params => parse(vm.runInContext('doGet', ctx)({ parameter: params })),
    get: params => g.raw(params).json,
    post: body => parse(vm.runInContext('doPost', ctx)({ postData: { contents: JSON.stringify(body) } })).json,
    run: name => vm.runInContext(name, ctx)(),
    edit: name => vm.runInContext('onEdit', ctx)({ range: { getSheet: () => sheets[name] } }),
    sheet: name => sheets[name],
    rows: name => (sheets[name] ? sheets[name].getDataRange().getValues() : null),
    make: (name, rows) => { const sh = book.insertSheet(name); rows.forEach(r => sh.appendRow(r)); return sh; },
    clearCache: () => { Object.keys(cache).forEach(k => delete cache[k]); }
  };
  return g;
}

module.exports = { load, Sheet };
