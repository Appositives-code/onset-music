// Turns lyric lines into the state a style needs at any song position. Everything is worked out from the position alone, so pausing and skipping just work.
export function prepare(raw, title, artist, duration) {
  const L = raw.map(([start, text]) => ({ start: Math.max(0, start), text: (text || '').trim() })).sort((a, b) => a.start - b.start), out = [];
  if (!L.length || L[0].start > 1.2) out.push({ start: 0, text: title || 'Lyrics', intro: true });
  for (let i = 0; i < L.length; i++) {
    const l = L[i], next = L[i + 1] ? L[i + 1].start : (duration || l.start + 6); if (!l.text) { if (next - l.start > 4) out.push({ start: l.start, text: title || '♪', rest: true }); continue; }
    out.push({ ...l });
    const need = 2.5 + l.text.length * .12; if (next - l.start > need + 7) out.push({ start: l.start + need, text: title || '♪', rest: true });
  }
  out.forEach((l, i) => {
    l.i = i; l.end = Math.max(l.start + .05, out[i + 1] ? out[i + 1].start : Math.max(duration || 0, l.start + 6)); l.dur = l.end - l.start;
    const w = l.text.split(/\s+/).filter(Boolean), total = w.reduce((a, q) => a + q.length + 2, 0) || 1, sing = Math.min(l.dur * .72, w.length * .42); let t = 0;
    l.words = w.map(q => { const a = t; t += (q.length + 2) / total * sing; return a; }); l.sung = sing;
  });
  return out;
}
export function indexAt(lines, p) { let a = 0, b = lines.length - 1, r = -1; while (a <= b) { const m = (a + b) >> 1; if (lines[m].start <= p) { r = m; a = m + 1; } else b = m - 1; } return r; }
