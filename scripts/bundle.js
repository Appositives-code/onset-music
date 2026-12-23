// Builds the stage for the app, or (--site) the website, and stamps the real repository name into both.
const { buildSync } = require('esbuild'), fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'), at = (...p) => path.join(root, ...p), brand = JSON.parse(fs.readFileSync(at('brand.json')));
if (process.env.GITHUB_REPOSITORY) { brand.repo = process.env.GITHUB_REPOSITORY; fs.writeFileSync(at('src', 'brand.gen.json'), JSON.stringify({ repo: brand.repo })); }
const o = { bundle: true, minify: true, logLevel: 'warning', target: ['chrome120', 'safari16.4', 'firefox115'], legalComments: 'none' };
if (process.argv.includes('--site')) {
  const out = at('site-dist'); fs.rmSync(out, { recursive: true, force: true }); fs.cpSync(at('site'), out, { recursive: true, filter: f => !f.endsWith('site.js') }); fs.cpSync(at('src', 'panel', 'styles'), path.join(out, 'styles'), { recursive: true }); for (const f of ['icon.png']) fs.copyFileSync(at('src', 'panel', f), path.join(out, f)); fs.copyFileSync(at('src', 'stage', 'inter.woff2'), path.join(out, 'inter.woff2'));
  buildSync({ ...o, entryPoints: [at('site', 'site.js')], outfile: path.join(out, 'site.js'), format: 'esm', splitting: false }); const v = JSON.parse(fs.readFileSync(at('package.json'))).version, f = path.join(out, 'index.html');
  fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replaceAll('{{name}}', brand.name).replaceAll('{{repo}}', brand.repo).replaceAll('{{tagline}}', brand.tagline).replaceAll('{{version}}', v).replaceAll('{{file}}', brand.name.replace(/ /g, '-'))); console.log('website ready in site-dist');
} else { buildSync({ ...o, entryPoints: [at('src', 'stage', 'app.js')], outfile: at('src', 'stage', 'bundle.js') }); console.log('stage ready'); }
