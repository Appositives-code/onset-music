// Any app that shows up in the Windows media controls works: Spotify, Apple Music, TIDAL, browsers and more.
const { spawn } = require('child_process'), path = require('path'), readline = require('readline');
const BROWSER = /chrome|msedge|firefox|brave|opera|vivaldi|arc/i;
class WinMedia {
  constructor(onState) { this.onState = onState; this.covers = new Map(); this.fails = 0; }
  start() {
    const file = path.join(__dirname, 'media-win.ps1').replace('app.asar' + path.sep, 'app.asar.unpacked' + path.sep), ps = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
    this.p = spawn(ps, ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', file, '-Owner', String(process.pid)], { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    readline.createInterface({ input: this.p.stdout }).on('line', l => { let m; try { m = JSON.parse(l); } catch { return; } this.take(m); });
    this.p.stderr.on('data', d => console.error('media:', String(d).slice(0, 300))); this.p.on('error', e => console.error('media:', e.message));
    this.p.on('exit', () => { if (!this.stopped) setTimeout(() => this.stopped || this.start(), Math.min(60000, 2000 * 2 ** this.fails++)); });
  }
  take(m) {
    if (m.ready) { this.ready = true; this.fails = 0; } else if (m.none) this.onState(null); else if (m.art) { this.covers.set(m.id, Buffer.from(m.art, 'base64')); if (this.covers.size > 4) this.covers.delete(this.covers.keys().next().value); this.waiting?.(); }
    else if (m.error) console.error('media:', m.error); else if (m.id !== undefined) this.onState(m.title ? { ...m, browser: BROWSER.test(m.app || '') } : null);
  }
  async art(s) { const end = Date.now() + 2500; while (!this.covers.has(s.id) && Date.now() < end) await new Promise(r => { this.waiting = r; setTimeout(r, 400); }); return this.covers.get(s.id) || null; }
  stop() { this.stopped = true; this.p?.kill(); }
}
module.exports = { WinMedia };
