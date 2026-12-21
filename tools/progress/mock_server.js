#!/usr/bin/env node
/* Code.gs behind a local web address, for testing the map against the real script logic
   without Google:

       node tools/progress/mock_server.js 8791            the sheet of a 15-18 group
       node tools/progress/mock_server.js 8793 11-14      the sheet of an 11-14 group

   GET /?…            the same queries the map and the trainers send to the web app
   GET /__rows?name=Checks                     the rows of a sheet, as JSON
   GET /__append?sheet=Checks&row=[…]          the teacher adds a row by hand (then onEdit runs)
   GET /__set?sheet=Checks&r=2&c=7&v=checked   the teacher changes a cell (then onEdit runs)
   The test students are fixed below. */
const http = require('http');
const { load } = require('./gas_mock');

const port = Number(process.argv[2]) || 8791;
const group = process.argv[3] === '11-14' ? '11-14' : '15-18';
const g = load({ fetch: 'ok' });
g.make('Students', [['Name', 'Code', 'Key', 'Group', 'Link']].concat(group === '11-14'
  ? [['Mila', '4821', 'MLAKEYMLAKEY', '11–14', ''], ['Noam', '6093', 'NMKEYNMKEYNM', '11–14', '']]      /* a long dash: typed 11-14 would be a date */
  : [['Ada', '7342', 'ADAKEYADAKEY', '15-18', ''], ['Boris', '5501', 'BRSKEYBRSKEY', '15-18', '']]));
g.run('checksSheet_');

http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  const q = Object.fromEntries(u.searchParams.entries());
  res.setHeader('access-control-allow-origin', '*');
  try {
    if (u.pathname === '/__rows') { res.end(JSON.stringify(g.rows(q.name))); return; }
    if (u.pathname === '/__append') { g.sheet(q.sheet).appendRow(JSON.parse(q.row)); g.edit(q.sheet); res.end('ok'); return; }
    if (u.pathname === '/__set') { g.sheet(q.sheet)._set(Number(q.r), Number(q.c), q.v); g.edit(q.sheet); res.end('ok'); return; }
    const out = g.raw(q);
    res.setHeader('content-type', out.mime === 'js' ? 'text/javascript' : 'application/json');
    res.end(out.text);
  } catch (err) {
    res.statusCode = 500; res.end(String(err && err.stack || err));
  }
}).listen(port, '127.0.0.1', () => console.log('listening ' + port));
