// A concert ticket. Every line is printed on the other side, and the ticket flips over to show it.
import { T, FF, canvas, texture, std, slab, shadow, sun, studio, aim, cl, eo, io, mix, wrap, Pool, hash, rr } from '../kit.js';
const W = 7.6, H = 3.5;
export default { id: 'ticket', name: 'Ticket', about: 'A concert ticket that flips to print the next line', bloom: 0, vignette: .3,
  build({ S, C, R, art, song }) {
    const a1 = canvas(1, 1)[1]; a1.drawImage(art, 0, 0, 1, 1); const d = a1.getImageData(0, 0, 1, 1).data, hsl = {}; new T.Color(d[0] / 255, d[1] / 255, d[2] / 255).getHSL(hsl); const hue = Math.round(hsl.h * 360), sat = Math.round(cl(hsl.s, 0, .75) * 100);
    const bgc = new T.Color(`hsl(${hue}, ${Math.round(sat * .7)}%, 34%)`); S.background = bgc; S.environment = studio(R, [['#ffffff', 5, 7, 4, -5, 7, 5], ['#ffffff', 2, 3, 8, 8, 1, 3]], 0x333338); sun(S, '#fff6ea', 2.6, [-4, 6, 8], 8, 2048);
    const wall = shadow(new T.Mesh(new T.PlaneGeometry(80, 50), std({ color: bgc, roughness: .95, envMapIntensity: .35 }))); wall.position.z = -2.1; S.add(wall);
    // Ticket outline with round notches where the stub tears off.
    const b = .02, x = W / 2 - b, y = H / 2 - b, r = .22, n = .2, cx = W / 2 - 2, q = Math.PI / 2, sh = new T.Shape(); sh.moveTo(-x + r, -y); sh.lineTo(cx - n, -y); sh.absarc(cx, -y, n, 2 * q, 0, true); sh.lineTo(x - r, -y); sh.absarc(x - r, -y + r, r, -q, 0); sh.lineTo(x, y - r); sh.absarc(x - r, y - r, r, 0, q); sh.lineTo(cx + n, y); sh.absarc(cx, y, n, 0, -2 * q, true); sh.lineTo(-x + r, y); sh.absarc(-x + r, y - r, r, q, 2 * q); sh.lineTo(-x, -y + r); sh.absarc(-x + r, -y + r, r, 2 * q, 3 * q);
    const G = new T.Group(); S.add(G); const paper = o => std({ roughness: .7, clearcoat: .25, clearcoatRoughness: .5, envMapIntensity: .45, ...o }), edge = paper({ color: 0xe9e2d2 }), geo = slab(W, H, 0, .035, b, sh), M = [paper({}), paper({})];
    const face = m => { const g = geo.clone(); g.clearGroups(); return g; }, ink = `hsl(${hue} ${sat}% 17%)`, stubC = 1624; // stub starts here on the 2048 px print
    const flatF = side => { const g = new T.ShapeGeometry(sh, 24), u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / W + .5, p.getY(i) / H + .5); const m = shadow(new T.Mesh(g, M[side])); m.position.z = side ? -.0385 : .0385; if (side) { m.rotation.x = Math.PI; } return m; };
    G.add(shadow(new T.Mesh(geo, edge)), flatF(0), flatF(1));
    const cut = (s, k) => s && s.length > k ? s.slice(0, k - 1).trim() + '…' : s || '';
    const pool = new Pool((l, i) => { const PW = 2048, PH = Math.round(PW * H / W), [c, g] = canvas(PW, PH); g.fillStyle = '#f6f0e2'; g.fillRect(0, 0, PW, PH); g.fillStyle = ink; const sx = Math.round((cx / W + .5) * PW);
      g.save(); g.beginPath(); g.rect(sx, 0, PW - sx, PH); g.clip(); g.drawImage(art, sx + (PW - sx) / 2 - PH / 2, 0, PH, PH); g.fillStyle = `hsl(${hue} ${sat}% 14% / .28)`; g.fillRect(sx, 0, PW - sx, PH); g.restore();
      g.strokeStyle = '#f6f0e2'; g.lineWidth = 9; g.setLineDash([4, 26]); g.lineCap = 'round'; g.beginPath(); g.moveTo(sx, 80); g.lineTo(sx, PH - 80); g.stroke(); g.setLineDash([]);
      g.save(); g.translate(PW - 118, PH / 2); g.rotate(-Math.PI / 2); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `700 58px ${FF}`; g.fillText('No. ' + String(i + 1).padStart(3, '0'), 0, 0); g.restore();
      g.fillStyle = ink; g.font = `600 46px ${FF}`; g.fillText(cut(song.title, 30), 104, 128); g.textAlign = 'right'; g.font = `500 46px ${FF}`; g.globalAlpha = .7; g.fillText(cut(song.artist, 22), sx - 90, 128); g.textAlign = 'left'; g.globalAlpha = 1; g.fillRect(104, 164, sx - 194, 4);
      const t = wrap(l.text, sx - 210, 190, 3, 780, -.035), lh = t.px * 1.06, y0 = 164 + (PH - 164 - 150) / 2 - (t.rows - 1) * lh / 2 + t.px * .36; g.font = `780 ${t.px}px ${FF}`; g.letterSpacing = t.px * -.035 + 'px'; t.words.forEach(w => g.fillText(w.q, 104 + w.x, y0 + w.row * lh)); g.letterSpacing = '0px';
      let bx = 104; for (let k = 0; bx < sx - 480; k++) { const w = 3 + Math.floor(hash(k + i * 31) * 4) * 4; g.fillRect(bx, PH - 124, w, 66); bx += w + 5 + Math.floor(hash(k + 9 + i) * 3) * 5; } g.font = `600 40px ${FF}`; g.textAlign = 'right'; g.fillText('Admit one', sx - 90, PH - 76);
      const tex = texture(c); return { root: new T.Group(), tex, dispose() { tex.dispose(); } }; }, R, 4);
    return { pool, draw(s) {
      const e = eo(s.age / 1.4), cur = pool.get(s.i, s), prev = pool.get(s.i - 1, s) || cur, f = s.i > 0 ? io(s.u / Math.min(.95, s.cur.dur * .6)) : 1, side = ((s.i % 2) + 2) % 2, set = (m, t) => { if (m.map !== t) { const first = !m.map; m.map = t; if (first) m.needsUpdate = true; } };
      set(M[side], cur.tex); set(M[1 - side], prev.tex); const lift = Math.sin(f * Math.PI) * (s.i > 0 ? 1 : 0), lean = i => (i % 2 ? 1 : -1) * .16;
      G.rotation.set((s.i - 1 + f) * Math.PI + mix(1.6, 0, e), 0, 0); G.position.set(0, mix(-3.5, 0, e), .2 + 1.5 * lift); G.rotation.order = 'XYZ'; aim(C, 0, 0, 0, mix(12, 9.3, e) + .3 * lift, .06, mix(lean(s.i - 1), lean(s.i), f));
      pool.get(s.i + 1, s);
    } };
  } };
