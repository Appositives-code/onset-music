const { app, BrowserWindow, Tray, Menu, nativeImage, ipcMain, screen, shell, powerMonitor, dialog } = require('electron'), path = require('path'), fs = require('fs'), { execFile } = require('child_process');
const brand = require('./brand'), { Settings } = require('./settings'), { Lyrics } = require('./lyrics'), { Updater } = require('./update');
const MAC = process.platform === 'darwin', WIN = process.platform === 'win32', argv = process.argv, SMOKE = argv.find(a => a.startsWith('--smoke='))?.slice(8), DEMO = argv.includes('--demo') || !!SMOKE;
const STYLES = [['messages', 'Messages'], ['maps', 'Maps'], ['record', 'Record'], ['labels', 'Labels'], ['alerts', 'Alerts'], ['island', 'Island'], ['ticket', 'Ticket'], ['search', 'Search'], ['board', 'Board'], ['receipt', 'Receipt'], ['watch', 'Watch'], ['neon', 'Neon']];
app.setName(brand.name); if (WIN) app.setAppUserModelId(brand.id); if (SMOKE) app.setPath('userData', path.join(SMOKE, 'profile'));
if (!SMOKE && !app.requestSingleInstanceLock()) app.quit(); else app.whenReady().then(start);

let set, lyrics, updater, media, tray, panel, quitting = false, song = null, clock = { p: 0, at: Date.now(), playing: false }, denied = null, status = 'idle', demoUntil = 0, load = 0, hideT, lastMenu = '';
const walls = new Map(); // display id → window
const page = (...p) => path.join(__dirname, '..', ...p), say = (win, c, v) => { if (win && !win.isDestroyed()) win.webContents.send(c, v); }, all = (c, v) => walls.forEach(w => say(w, c, v));
const prefs = { preload: page('preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false };
const lock = w => { w.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); w.webContents.on('will-navigate', e => e.preventDefault()); return w; };
const key = s => `${s.title}\n${s.artist}`.toLowerCase(), previewing = () => DEMO || Date.now() < demoUntil;

// The desktop windows
function makeWall(d) {
  const b = d.bounds, w = lock(new BrowserWindow({ x: b.x, y: b.y, width: b.width, height: b.height, show: false, frame: false, ...(MAC ? { type: 'desktop' } : {}), hasShadow: false, roundedCorners: false, resizable: false, movable: false, minimizable: false, maximizable: false, fullscreenable: false, focusable: false, skipTaskbar: true, enableLargerThanScreen: true, hiddenInMissionControl: true, backgroundColor: '#000000', webPreferences: { ...prefs, backgroundThrottling: MAC } }));
  w.setIgnoreMouseEvents(true); if (MAC) { w.setVisibleOnAllWorkspaces(true, { skipTransformProcessType: true }); w.setBounds(b); }
  w.on('close', e => { if (!quitting && !w.leaving) e.preventDefault(); }); w.webContents.on('render-process-gone', (_, r) => { console.error('stage stopped:', r.reason); w.leaving = true; walls.delete(d.id); w.destroy(); setTimeout(layout, 3000); });
  w.loadFile(page('stage', 'index.html')); walls.set(d.id, w); return w;
}
function pin(w, d) { if (!WIN || w.pinned) return; try { w.pinned = require('./desktop-win').attach(w, screen.dipToScreenRect(null, d.bounds)); if (w.pinned.startsWith('no')) { console.error('desktop:', w.pinned); w.pinned = null; } } catch (e) { console.error('desktop:', e.message); } return w.pinned; }
function wanted() { const ds = screen.getAllDisplays(), v = set.v.display; if (v === 'all') return ds; return [ds.find(d => String(d.id) === v) || screen.getPrimaryDisplay()]; }
const visible = () => set.v.on && !!song && (previewing() || clock.playing || set.v.stopped === 'keep' || !!hideT);
function layout() {
  if (quitting) return; const want = visible() ? wanted() : []; for (const [id, w] of walls) if (visible() && !want.some(d => d.id === id)) { walls.delete(id); w.leaving = true; w.destroy(); }
  want.forEach(d => { const w = walls.get(d.id) || makeWall(d); if (w.ready) show(w, d); }); if (!visible()) walls.forEach(hide); menu(); state();
}
function show(w, d) {
  if (w.live) return; w.live = true; clearInterval(w.fade); say(w, 'look', look()); say(w, 'song', w.sent === song ? null : (w.sent = song)); say(w, 'clock', clock);
  if (WIN) { if (!w.pinned && !pin(w, d)) { w.live = false; return; } w.showInactive(); pin(w, d); return; }
  if (!MAC) { w.showInactive(); return; } w.setOpacity(0); w.showInactive(); let o = 0; w.fade = setInterval(() => { o += .06; if (w.isDestroyed() || o >= 1) { clearInterval(w.fade); o = 1; } if (!w.isDestroyed()) w.setOpacity(o); }, 16);
}
function hide(w) {
  if (!w.live) return; w.live = false; clearInterval(w.fade); if (!MAC) return w.hide(); let o = w.getOpacity(); w.fade = setInterval(() => { o -= .05; if (w.isDestroyed()) return clearInterval(w.fade); if (o <= 0) { clearInterval(w.fade); w.hide(); } else w.setOpacity(o); }, 16);
}
const look = () => ({ style: set.v.style, fps: powerMonitor.isOnBatteryPower() ? 30 : set.v.fps, quality: set.v.quality, dim: set.v.dim, pause: w32hidden, offset: song && !previewing() ? set.offset(key(song)) : 0 });
let w32hidden = false;

// The song
async function onState(s) {
  if (previewing()) return; if (s?.browser && !s.artist) s = null; if (!s) { if (song) { clock = { ...clock, p: at(), at: Date.now(), playing: false }; status = 'idle'; all('clock', clock); stopSoon(); state(); } return; }
  const same = song && song.id === s.id && song.app === s.app, was = clock.playing; clock = { p: s.position || 0, at: s.at || Date.now(), playing: s.playing };
  if (!same) return change(s); all('clock', clock); say(panel, 'clock', clock); if (s.playing) { if (!was) { clearTimeout(hideT); hideT = null; layout(); } } else if (was) stopSoon();
}
const at = () => clock.p + (clock.playing ? (Date.now() - clock.at) / 1000 : 0);
function stopSoon() { clearTimeout(hideT); hideT = setTimeout(() => { hideT = null; layout(); }, 2500); }
async function change(s) {
  const n = ++load; status = 'looking'; if (set.v.shuffle && song) set.set('style', STYLES[(STYLES.findIndex(x => x[0] === set.v.style) + 1 + Math.floor(Math.random() * (STYLES.length - 1))) % STYLES.length][0]);
  const [found, art] = await Promise.all([lyrics.find(s).catch(e => { console.error('lyrics:', e.message); return null; }), Promise.race([media.art(s).catch(() => null), new Promise(r => setTimeout(r, 3500, null))])]); if (n !== load || previewing()) return;
  status = found === null ? 'offline' : found.found ? 'found' : 'none'; if (s.browser && status !== 'found') { song = null; status = 'idle'; return layout(); } // not every video is a song
  use(s, found?.found ? found.lines : [[0, s.title], [4, s.artist ? 'by ' + s.artist : s.title]], art);
}
const mime = b => b[0] === 0x89 ? 'png' : b[0] === 0x52 ? 'webp' : 'jpeg';
function use(s, lines, art) { song = { app: s.app, id: s.id, title: s.title, artist: s.artist || '', album: s.album || '', duration: s.duration || 0, lines, art: art?.length ? `data:image/${mime(art)};base64,${art.toString('base64')}` : null, demo: !!s.demo }; clearTimeout(hideT); hideT = null; walls.forEach(w => { if (w.live) { say(w, 'look', look()); w.sent = song; say(w, 'song', song); say(w, 'clock', clock); } }); layout(); }
function demo(seconds) { demoUntil = Date.now() + seconds * 1000; status = 'found'; clock = { p: 1.2, at: Date.now(), playing: true }; if (!song?.demo) use({ app: 'Preview', id: 'demo', demo: true }, [], null); else { all('look', look()); all('clock', clock); layout(); } if (!DEMO) { clearTimeout(demo.t); demo.t = setTimeout(() => { song = null; clock = { p: 0, at: Date.now(), playing: false }; status = 'idle'; layout(); media?.soon?.(0); }, seconds * 1000); } }

// Settings window
function openPanel() {
  if (panel) { panel.show(); panel.focus(); front(); return; }
  panel = lock(new BrowserWindow({ width: 980, height: 700, minWidth: 820, minHeight: 560, show: false, title: brand.name, titleBarStyle: MAC ? 'hiddenInset' : 'hidden', trafficLightPosition: { x: 20, y: 20 }, ...(WIN ? { titleBarOverlay: { color: '#00000000', symbolColor: '#8a8a92', height: 44 }, backgroundMaterial: 'mica' } : {}), ...(MAC ? { vibrancy: 'under-window', visualEffectState: 'active' } : {}), backgroundColor: MAC || WIN ? '#00000000' : '#f4f5f7', icon: MAC ? undefined : page('panel', 'icon.png'), webPreferences: prefs }));
  panel.once('ready-to-show', () => { panel.show(); front(); state(); }); panel.on('closed', () => { panel = null; }); panel.setMenu?.(null); panel.loadFile(page('panel', 'index.html'));
}
const front = () => { if (MAC) app.focus({ steal: true }); }; // a menu bar app is not brought forward by itself
const inApps = () => !MAC || !app.isPackaged || app.isInApplicationsFolder();
function state() { say(panel, 'state', { brand: { name: brand.name, version: app.getVersion(), site: site() }, styles: STYLES.map(s => s[0]), set: { ...set.v, offsets: undefined }, song: song && { title: song.title || 'City Lights', artist: song.artist || 'Demo song', app: song.app, art: song.art, demo: song.demo, playing: clock.playing, offset: song.demo ? 0 : set.offset(key(song)) }, status, denied, update: updater.s, inApps: inApps(), displays: screen.getAllDisplays().map((d, i) => ({ id: String(d.id), name: d.label || `Display ${i + 1}` })) }); }
const site = () => { const [o, r] = brand.repo.split('/'); return o === 'OWNER' ? null : `https://${o.toLowerCase()}.github.io/${r}/`; };
function menu() {
  if (!tray) return; const u = updater.s, t = song && !song.demo ? `${song.title}${song.artist ? '  ·  ' + song.artist : ''}` : 'Nothing playing', items = [
    { label: t.length > 48 ? t.slice(0, 47) + '…' : t, enabled: false }, { type: 'separator' }, { label: 'Show lyrics', type: 'checkbox', checked: set.v.on, click: i => { set.set('on', i.checked); layout(); } },
    { label: 'Style', submenu: STYLES.map(([id, label]) => ({ label, type: 'radio', checked: set.v.style === id, click: () => style(id) })) }, { type: 'separator' }, ...(u.state === 'ready' ? [{ label: 'Restart to update', click: () => updater.install() }] : []), { label: `Open ${brand.name}`, click: openPanel }, { label: `Quit ${brand.name}`, accelerator: MAC ? 'Command+Q' : undefined, click: () => app.quit() }];
  const sig = JSON.stringify(items); if (sig === lastMenu) return; lastMenu = sig; tray.setContextMenu(Menu.buildFromTemplate(items));
}
function style(id) { set.set('style', id); all('look', look()); if (set.v.on && !clock.playing && !DEMO || previewing() && !DEMO) demo(16); layout(); }

function start() {
  if (MAC) app.dock?.hide(); const dir = app.getPath('userData'); set = new Settings(path.join(dir, 'settings.json')); lyrics = new Lyrics(path.join(dir, 'Lyrics')); updater = new Updater(s => { menu(); state(); if (argv.includes('--update-now')) { console.log('update:', s.state, s.next || '', s.error || ''); if (s.state === 'ready') setTimeout(() => updater.install(), 500); } });
  Menu.setApplicationMenu(MAC ? Menu.buildFromTemplate([{ label: brand.name, submenu: [{ role: 'about' }, { type: 'separator' }, { role: 'hide' }, { role: 'quit' }] }, { role: 'editMenu' }, { label: 'Window', submenu: [{ role: 'minimize' }, { role: 'close' }] }]) : null);
  const icon = nativeImage.createFromPath(page('panel', MAC ? 'trayTemplate.png' : 'tray.png')); if (MAC) icon.setTemplateImage(true); try { tray = new Tray(icon); tray.setToolTip(brand.name); if (!MAC) tray.on('click', openPanel); } catch (e) { console.error('menu:', e.message); }
  const own = e => { const w = BrowserWindow.fromWebContents(e.sender); return w && (w === panel || [...walls.values()].includes(w)); }, on = (c, f) => ipcMain.handle(c, (e, ...a) => own(e) ? f(e, ...a) : undefined);
  on('ready', e => { const w = BrowserWindow.fromWebContents(e.sender); if (w === panel) return state(); w.ready = true; w.live = false; w.sent = null; layout(); });
  on('set', (_, k, v) => { if (k === 'style') { if (STYLES.some(s => s[0] === v)) style(v); return; } if (!set.set(k, v)) return; if (k === 'login' && app.isPackaged) app.setLoginItemSettings({ openAtLogin: v, openAsHidden: true }); all('look', look()); layout(); });
  on('offset', (_, x) => { if (!song || song.demo || typeof x !== 'number' || !isFinite(x)) return; set.setOffset(key(song), x); all('look', look()); state(); });
  on('preview', () => demo(16)); on('refetch', async () => { if (!song || song.demo) return; const s = song; status = 'looking'; state(); const f = await lyrics.find(s, { fresh: true }).catch(() => null); if (song !== s) return; status = f === null ? 'offline' : f.found ? 'found' : 'none'; if (f?.found) { song = { ...s, lines: f.lines }; walls.forEach(w => { w.sent = song; say(w, 'song', song); }); } state(); });
  on('update', () => { if (updater.s.state !== 'off') updater.s.state === 'ready' || updater.check(); }); on('install', () => updater.install()); on('move', () => { try { return app.moveToApplicationsFolder(); } catch (e) { return false; } });
  on('privacy', () => shell.openExternal('x-apple.systempreferences:com.apple.preference.security?Privacy_Automation')); on('again', () => new Promise(r => { if (!MAC) return r(); execFile('/usr/bin/tccutil', ['reset', 'AppleEvents', brand.id], () => { media.soon(200); r(); }); }));
  on('open', (_, what) => { if (what === 'site' && site()) shell.openExternal(site()); if (what === 'lyrics') shell.openExternal('https://lrclib.net'); }); on('stats', (e, v) => { stats[v?.style] = v; });
  const relay = () => { walls.forEach(w => { w.leaving = true; w.destroy(); }); walls.clear(); setTimeout(layout, 400); }; let rt; const later = () => { clearTimeout(rt); rt = setTimeout(relay, 600); }; screen.on('display-added', later); screen.on('display-removed', later); screen.on('display-metrics-changed', (_, d, what) => { if (what.includes('bounds') || what.includes('scaleFactor')) later(); });
  ['on-battery', 'on-ac'].forEach(e => powerMonitor.on(e, () => all('look', look()))); powerMonitor.on('resume', () => media?.soon?.(500));
  if (WIN) setInterval(() => { if (!walls.size) return; const c = require('./desktop-win').covered(); if (c !== w32hidden) { w32hidden = c; all('look', look()); } }, 1500);
  if (SMOKE) return smoke(); if (DEMO) demo(1e6); else if (MAC || WIN) { media = MAC ? new (require('./media-mac').MacMedia)(onState, d => { if (d !== denied) { denied = d; state(); } }) : new (require('./media-win').WinMedia)(onState); media.start(); }
  updater.start(); if (!set.v.welcomed || DEMO) { set.set('welcomed', true); openPanel(); }
}
app.on('second-instance', openPanel); app.on('activate', openPanel); app.on('window-all-closed', () => {}); app.on('before-quit', () => { quitting = true; media?.stop(); });

// Self-test used by the builds: shows every style on the real desktop and saves what it drew.
const stats = {}; async function smoke() {
  const wait = ms => new Promise(r => setTimeout(r, ms)), res = { platform: process.platform, arch: process.arch, version: app.getVersion(), styles: {}, errors: [] }, shot = async (w, n) => { let i; for (let k = 0; ; k++) try { i = await w.webContents.capturePage(); if (i.isEmpty()) throw new Error(n + ' was empty'); break; } catch (e) { if (k === 5) throw e; await wait(700); } fs.writeFileSync(path.join(SMOKE, n + '.png'), i.toPNG()); const b = i.resize({ width: 32, height: 20 }).toBitmap(); let lo = 255, hi = 0; for (let j = 0; j < b.length; j += 4) { const v = (b[j] + b[j + 1] + b[j + 2]) / 3; lo = Math.min(lo, v); hi = Math.max(hi, v); } return hi - lo; };
  const screenShot = n => new Promise(r => { const f = path.join(SMOKE, n + '.png'); if (MAC) execFile('/usr/sbin/screencapture', ['-x', f], e => { if (e) res.errors.push('screencapture: ' + e.message); r(); }); else if (WIN) execFile('powershell.exe', ['-NoProfile', '-Command', `Add-Type -AssemblyName System.Windows.Forms,System.Drawing; $b=[Windows.Forms.SystemInformation]::VirtualScreen; $i=New-Object Drawing.Bitmap $b.Width,$b.Height; [Drawing.Graphics]::FromImage($i).CopyFromScreen($b.Left,$b.Top,0,0,$i.Size); $i.Save('${f.replace(/'/g, "''")}')`], e => { if (e) res.errors.push('screenshot: ' + e.message); r(); }); else r(); });
  try {
    fs.mkdirSync(SMOKE, { recursive: true }); demo(1e6); for (let i = 0; i < 100 && ![...walls.values()][0]?.live; i++) await wait(200); const w = [...walls.values()][0]; if (!w?.live) throw new Error('the desktop window never appeared'); w.webContents.on('console-message', e => { if (e.level === 'error') res.errors.push(e.message.slice(0, 300)); });
    const only = argv.find(a => a.startsWith('--only='))?.slice(7).split(','); for (const [id] of STYLES.filter(x => !only || only.includes(x[0]))) { set.set('style', id); clock = { p: 6.2, at: Date.now(), playing: true }; all('look', look()); all('clock', clock); await wait(4500); const range = await shot(w, 'style-' + id); res.styles[id] = { range: Math.round(range), ...stats[id] }; if (range < 12) res.errors.push(id + ' drew nothing'); }
    res.layer = w.pinned || (MAC ? 'desktop type' : 'plain window'); await screenShot('desktop'); openPanel(); await wait(2500); await shot(panel, 'panel'); await screenShot('desktop-with-window');
    if (MAC || WIN) { const seen = await new Promise(r => { let done; const f = s => { if (done) return; done = true; r(s); }; if (MAC) { execFile('/usr/bin/osascript', ['-l', 'JavaScript', '-e', '1+1'], (e, o) => f(e ? 'failed: ' + e.message : 'osascript ' + o.trim())); } else { const m = new (require('./media-win').WinMedia)(() => {}); m.start(); const t = setInterval(() => { if (m.ready) { clearInterval(t); m.stop(); f('media reader ready'); } }, 200); setTimeout(() => { clearInterval(t); m.stop(); f('failed: the media reader never started'); }, 20000); } }); res.media = seen; if (seen.startsWith('failed')) res.errors.push(seen); }
  } catch (e) { res.errors.push(e.stack || e.message); }
  fs.writeFileSync(path.join(SMOKE, 'result.json'), JSON.stringify(res, null, 1)); console.log(JSON.stringify(res)); quitting = true; app.exit(res.errors.length ? 1 : 0);
}
