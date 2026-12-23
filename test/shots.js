// node test/shots.js outdir style t1,t2,... [WxH]
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => { const [, , out, id, ts, size = '1280x720', extra = '{}'] = process.argv, [w, h] = size.split('x').map(Number); fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'] }), p = await b.newPage({ viewport: { width: w, height: h } }); let bad = 0; p.on('pageerror', e => { bad++; console.log(id, 'ERR', e.message.slice(0, 300)); }); p.on('console', m => { if (m.type() === 'error') { bad++; console.log(id, m.text().slice(0, 500)); } });
  await p.goto('file://' + path.resolve(__dirname, 'lab.html')); await p.evaluate(o => lab(JSON.parse(o)), extra); await p.evaluate(id => stage.setStyle(id), id);
  for (const t of ts.split(',').map(Number)) { const u = await p.evaluate(t => { stage.frame(t, { age: t, force: true }); return stage.R.domElement.toDataURL('image/jpeg', .93); }, t); fs.writeFileSync(`${out}/${id}-${String(Math.round(t * 100)).padStart(5, '0')}.jpg`, Buffer.from(u.split(',')[1], 'base64')); }
  await b.close(); process.exit(bad ? 1 : 0); })();
