// Updates inside the app, from the project's GitHub releases. Nobody has to download an installer again.
const { app } = require('electron'), fs = require('fs'), path = require('path'), crypto = require('crypto'), { execFileSync, spawn } = require('child_process'), { Readable } = require('stream'), { pipeline } = require('stream/promises');
const brand = require('./brand');
const newer = (a, b) => { const p = v => String(v).replace(/^v/, '').split('-')[0].split('.').map(n => +n || 0), x = p(a), y = p(b); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
const asset = (rel, arch) => (rel.assets || []).find(a => a.name.endsWith(`-mac-${arch}.zip`));
class Updater {
  constructor(onChange) { this.onChange = onChange; this.s = { state: 'idle', version: app.getVersion() }; }
  put(o) { this.s = { ...this.s, ...o }; this.onChange(this.s); }
  start() { if (!app.isPackaged || brand.repo === 'OWNER/REPO') return this.put({ state: 'off' }); setTimeout(() => this.check(), 8000); this.t = setInterval(() => this.check(), 6 * 36e5); }
  async check() {
    if (['checking', 'downloading', 'ready', 'off'].includes(this.s.state)) return; this.put({ state: 'checking', error: null });
    try { await (process.platform === 'win32' ? this.win() : this.mac()); } catch (e) { console.error('update:', e.message); this.put({ state: 'error', error: 'Could not check for updates.' }); }
  }
  async win() {
    const { autoUpdater: u } = require('electron-updater'); if (!this.u) { this.u = u; u.autoDownload = true; u.autoInstallOnAppQuit = true; u.on('update-available', i => this.put({ state: 'downloading', next: i.version, progress: 0 })); u.on('download-progress', p => this.put({ progress: p.percent / 100 })); u.on('update-not-available', () => this.put({ state: 'latest' })); u.on('update-downloaded', i => this.put({ state: 'ready', next: i.version })); u.on('error', () => this.put({ state: 'error', error: 'Could not check for updates.' })); }
    await u.checkForUpdates();
  }
  async mac() {
    const r = await fetch(`https://api.github.com/repos/${brand.repo}/releases/latest`, { headers: { Accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout(15000) }); if (r.status === 404) return this.put({ state: 'latest' }); if (!r.ok) throw new Error('GitHub answered ' + r.status);
    const rel = await r.json(), a = asset(rel, process.arch); if (!newer(rel.tag_name, app.getVersion()) || !a) return this.put({ state: 'latest' });
    if (!/^sha256:[0-9a-f]{64}$/.test(a.digest || '')) throw new Error('no checksum on the update');
    this.put({ state: 'downloading', next: rel.tag_name.replace(/^v/, ''), progress: 0 }); const dir = path.join(app.getPath('userData'), 'update'); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    const zip = path.join(dir, 'update.zip'), h = crypto.createHash('sha256'), d = await fetch(a.browser_download_url); if (!d.ok) throw new Error('download answered ' + d.status); let got = 0, shown = 0;
    await pipeline(Readable.fromWeb(d.body), async function* (src) { for await (const c of src) { h.update(c); got += c.length; const p = got / a.size; if (p - shown > .02) { shown = p; this.put({ progress: p }); } yield c; } }.bind(this), fs.createWriteStream(zip));
    if ('sha256:' + h.digest('hex') !== a.digest) throw new Error('the update did not match its checksum');
    execFileSync('/usr/bin/ditto', ['-x', '-k', zip, path.join(dir, 'new')]); fs.rmSync(zip); const name = fs.readdirSync(path.join(dir, 'new')).find(n => n.endsWith('.app')); if (!name) throw new Error('no app in the update'); this.app = path.join(dir, 'new', name);
    const id = execFileSync('/usr/bin/plutil', ['-extract', 'CFBundleIdentifier', 'raw', path.join(this.app, 'Contents', 'Info.plist')]).toString().trim(); if (id !== brand.id) throw new Error('the update is for a different app'); execFileSync('/usr/bin/codesign', ['--verify', '--deep', this.app]);
    this.put({ state: 'ready' });
  }
  install() {
    if (this.s.state !== 'ready') return false; if (process.platform === 'win32') { this.u.quitAndInstall(true, true); return true; }
    const old = path.resolve(app.getPath('exe'), '../../..'), named = path.join(path.dirname(old), path.basename(this.app)), to = fs.existsSync(named) ? old : named; // never write over another app
    if (!old.endsWith('.app') || old.startsWith('/Volumes/') || old.includes('/AppTranslocation/')) { this.put({ error: `Move ${brand.name} to your Applications folder, then try again.` }); return false; }
    try { fs.accessSync(path.dirname(old), fs.constants.W_OK); } catch { this.put({ error: `${brand.name} can't change this folder. Sign in as an administrator and try again.` }); return false; }
    // Wait for this app to close, swap the two, and put the old one back if the swap fails.
    const sh = 'while /bin/kill -0 "$1" 2>/dev/null; do /bin/sleep 0.2; done; b="$2.old"; /bin/rm -rf "$b"; /bin/mv "$2" "$b" || { /usr/bin/open "$2"; exit 1; }; if /usr/bin/ditto "$3" "$4"; then /bin/rm -rf "$b" "$3"; /usr/bin/open "$4"; else /bin/rm -rf "$4"; /bin/mv "$b" "$2"; /usr/bin/open "$2"; fi';
    spawn('/bin/sh', ['-c', sh, 'sh', String(process.pid), old, this.app, to], { detached: true, stdio: 'ignore' }).unref(); app.quit(); return true;
  }
}
module.exports = { Updater, newer, asset };
