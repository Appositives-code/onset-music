// Finds line-by-line lyrics on LRCLIB and keeps them on disk, so a song is only looked up once.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const API = 'https://lrclib.net/api/', UA = 'DesktopLyrics/1.0';
const clean = t => (t || '').replace(/\s*(\(|\[| - ).*$/, '').trim() || t || '';
function parse(lrc) {
  const out = []; let shift = 0;
  for (const row of (lrc || '').split(/\r?\n/)) {
    const o = row.match(/^\[offset:\s*([+-]?\d+)\s*\]/i); if (o) { shift = +o[1] / 1000; continue; }
    const m = row.match(/^((?:\[\d{1,3}:\d{2}(?:[.:]\d{1,3})?\]\s*)+)(.*)$/); if (!m) continue;
    const text = m[2].replace(/<\d+:\d+(?:\.\d+)?>/g, '').replace(/\s+/g, ' ').trim();
    for (const t of m[1].matchAll(/\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g)) out.push([+t[1] * 60 + +t[2] + (t[3] ? +t[3] / 10 ** t[3].length : 0), text]);
  }
  return out.map(([t, x]) => [Math.max(0, Math.round((t - shift) * 1000) / 1000), x]).sort((a, b) => a[0] - b[0]);
}
class Lyrics {
  constructor(dir, get = fetch) { this.dir = dir; this.get = get; }
  file(s) { return path.join(this.dir, crypto.createHash('sha1').update([s.title, s.artist, Math.round(s.duration || 0)].join('\n').toLowerCase()).digest('hex') + '.json'); }
  async ask(route, q) {
    const u = new URL(route, API); for (const k in q) if (q[k]) u.searchParams.set(k, q[k]);
    const r = await this.get(u, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(9000) }); if (r.status === 404) return null; if (!r.ok) throw new Error('lyrics service answered ' + r.status); return r.json();
  }
  // Returns { lines, found }. Throws only when the network fails, so a song without lyrics is not asked for again at once.
  async find(song, { fresh = false } = {}) {
    const f = this.file(song); if (!fresh) try { const c = JSON.parse(fs.readFileSync(f, 'utf8')); if (c.found || Date.now() - c.at < 3 * 864e5) return c; } catch {}
    const near = r => !song.duration || !r.duration || Math.abs(r.duration - song.duration) <= 4, d = song.duration ? String(Math.round(song.duration)) : ''; let hit = null;
    if (song.artist) { hit = await this.ask('get', { track_name: song.title, artist_name: song.artist, album_name: song.album, duration: d }); if (!hit?.syncedLyrics) hit = null; }
    if (!hit) for (const q of [{ track_name: clean(song.title), artist_name: clean(song.artist).split(/,|&| feat/i)[0].trim() }, { q: `${clean(song.title)} ${song.artist || ''}`.trim() }]) {
      const list = (await this.ask('search', q)) || []; hit = list.filter(r => r.syncedLyrics && near(r) && clean(r.trackName).toLowerCase() === clean(song.title).toLowerCase()).sort((a, b) => Math.abs(a.duration - song.duration) - Math.abs(b.duration - song.duration))[0]; if (hit) break;
    }
    const lines = parse(hit?.syncedLyrics), res = { lines, found: lines.some(l => l[1]), at: Date.now() };
    try { fs.mkdirSync(this.dir, { recursive: true }); fs.writeFileSync(f, JSON.stringify(res)); } catch {} return res;
  }
}
module.exports = { Lyrics, parse, clean };
