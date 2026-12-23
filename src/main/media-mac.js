// Reads the current song from Spotify and Music. The players announce changes, so this only looks every few seconds to stay in time.
const { execFile } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const JXA = `function run(){const o=[];for(const [id,name,ms] of [['com.spotify.client','Spotify',1000],['com.apple.Music','Music',1]]){try{const a=Application(id);if(!a.running())continue;const st=a.playerState();if(st==='stopped')continue;const t=a.currentTrack;const r={app:name,playing:st==='playing',id:String(ms>1?t.id():t.persistentID()),title:t.name(),artist:t.artist(),album:t.album(),duration:t.duration()/ms,art:ms>1?t.artworkUrl():''};r.position=a.playerPosition();r.at=Date.now();o.push(r)}catch(e){o.push({app:name,error:e.errorNumber||0})}}return JSON.stringify(o)}`;
const osa = args => new Promise((ok, no) => execFile('/usr/bin/osascript', args, { timeout: 8000, maxBuffer: 4e6 }, (e, out) => e ? no(e) : ok(out)));
const pick = list => { const s = list.filter(x => !x.error && x.title); return s.find(x => x.playing) || s[0] || null; };
class MacMedia {
  constructor(onState, onDenied) { this.onState = onState; this.onDenied = onDenied; }
  start() { const { systemPreferences } = require('electron'); this.subs = ['com.spotify.client.PlaybackStateChanged', 'com.apple.Music.playerInfo'].map(n => systemPreferences.subscribeNotification(n, () => this.soon(120))); this.soon(0); }
  soon(ms) { clearTimeout(this.t); this.t = setTimeout(() => this.look(), ms); }
  async look() {
    if (this.busy) { this.again = true; return; } this.busy = true; let s = null;
    try { const list = JSON.parse(await osa(['-l', 'JavaScript', '-e', JXA])); s = pick(list); this.onDenied(s ? null : (list.find(x => x.error === -1743) || {}).app || null); this.onState(s); } catch (e) { console.error('media:', e.message.slice(0, 200)); }
    this.busy = false; if (this.stopped) return; this.soon(this.again ? 50 : s?.playing ? 3000 : 12000); this.again = false;
  }
  async art(s) {
    if (s.art) { const u = new URL(s.art); if (u.protocol !== 'https:') return null; const r = await fetch(u, { signal: AbortSignal.timeout(6000) }); return r.ok ? Buffer.from(await r.arrayBuffer()) : null; }
    if (s.app !== 'Music') return null; const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'cover-')), 'art');
    try { await osa(['-e', 'on run argv', '-e', 'tell application id "com.apple.Music" to set x to raw data of artwork 1 of current track', '-e', 'set h to open for access POSIX file (item 1 of argv) with write permission', '-e', 'set eof h to 0', '-e', 'write x to h', '-e', 'close access h', '-e', 'end run', f]); return fs.readFileSync(f); } catch { return null; } finally { fs.rmSync(path.dirname(f), { recursive: true, force: true }); }
  }
  stop() { this.stopped = true; clearTimeout(this.t); const { systemPreferences } = require('electron'); (this.subs || []).forEach(i => systemPreferences.unsubscribeNotification(i)); }
}
module.exports = { MacMedia, pick };
