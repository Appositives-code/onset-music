// A neon sign on a brick wall. Every word lights up as it is sung, and lights the wall with it.
import { T, Line, Pool, canvas, texture, std, aim, cl, eo, io, mix, tint, seeded, hash } from '../kit.js';
function bricks() {
  const [c, g] = canvas(2048, 1024), [bc, b] = canvas(2048, 1024), rnd = seeded(41); g.fillStyle = '#4b403c'; g.fillRect(0, 0, 2048, 1024); b.fillStyle = '#303030'; b.fillRect(0, 0, 2048, 1024);
  for (let r = 0; r < 16; r++) for (let i = -1; i < 9; i++) { const x = i * 256 + (r % 2) * 128 + 5, y = r * 64 + 5, l = 30 + rnd() * 13, w = 246, h = 54; g.fillStyle = `hsl(${12 + rnd() * 10} ${26 + rnd() * 14}% ${l}%)`; g.beginPath(); g.roundRect(x, y, w, h, 5); g.fill(); b.fillStyle = `hsl(0 0% ${64 + rnd() * 20}%)`; b.beginPath(); b.roundRect(x + 2, y + 2, w - 4, h - 4, 7); b.fill(); }
  for (let i = 0; i < 26000; i++) { const x = rnd() * 2048, y = rnd() * 1024, a = rnd() * .13, q = rnd() < .5 ? 0 : 255; g.fillStyle = `rgba(${q},${q},${q},${a * .7})`; g.fillRect(x, y, 1 + rnd() * 3, 1 + rnd() * 3); b.fillStyle = `rgba(${q},${q},${q},${a})`; b.fillRect(x, y, 1 + rnd() * 4, 1 + rnd() * 3); }
  const t = texture(c), u = new T.CanvasTexture(bc); u.anisotropy = 8; [t, u].forEach(k => { k.wrapS = k.wrapT = T.RepeatWrapping; k.repeat.set(3, 3); }); return [t, u];
}
// Glass that flickers for a moment, then stays lit.
const spark = (u, k) => u < 0 ? 0 : u > .34 ? 1 : u < .05 ? .8 : u < .12 ? .08 : u < .18 ? .7 + .3 * hash(k) : u < .23 ? .2 : mix(.6, 1, (u - .23) / .11);
export default { id: 'neon', name: 'Neon', about: 'A neon sign that lights each word as it is sung', bloom: .34, vignette: .42,
  build({ S, C, R, art }) {
    const { h } = tint(art), far = Math.abs(((h - 190 + 540) % 360) - 180) > 60 ? 190 : 328, lum = c => .2126 * c.r + .7152 * c.g + .0722 * c.b, hues = [h, far].map(a => { const c = new T.Color(`hsl(${a}, 100%, 60%)`); return c.multiplyScalar(Math.min(1.1, .27 / lum(c))); }); // equally bright, whatever the colour
    S.background = new T.Color(0x020203); const [map, bump] = bricks(), wall = new T.Mesh(new T.PlaneGeometry(36, 18), std({ map, bumpMap: bump, bumpScale: 5, roughness: .82 })); wall.position.z = -.55; S.add(wall); S.add(new T.AmbientLight(0x8890b0, .75));
    const lamps = [-2.7, 0, 2.7].map(x => { const l = new T.PointLight(0xffffff, 0, 16, 1.7); l.position.set(x, 0, .95); S.add(l); return l; }), tube = (g, w, x, y, px) => { g.lineJoin = g.lineCap = 'round'; g.strokeStyle = '#ffffff70'; g.lineWidth = px * .075; g.strokeText(w, x, y); g.strokeStyle = '#fff'; g.lineWidth = px * .036; g.strokeText(w, x, y); };
    const pool = new Pool(l => { const t = new Line(l.text, { width: 8.4, size: 1.15, rows: 3, weight: 500, align: 'center', lead: 1.16, res: 220, paint: tube }); t.children.forEach(m => { m.material.blending = T.AdditiveBlending; }); return t; }, R);
    return { pool, draw(s) {
      const show = [], g = pool.get(s.i, s), before = pool.get(s.i - 1, s), out = before ? cl(1 - s.u / .16) : 0; const put = (q, i, on) => { if (!q) return; if (!q.parent) S.add(q); show.push(q); const l = s.lines[i], c = hues[((i % 2) + 2) % 2], wide = Math.max(...q.children.map(m => m.userData.x + m.userData.w / 2)); q.position.set(-wide / 2, (q.rows - 1) * q.k * .58, 0); let sum = 0; q.children.forEach((m, j) => { const v = on ? spark(Math.min(s.u, s.age - .5) - .1 - l.words[j], j + i * 7) : out; sum += v; m.position.set(m.userData.x, m.userData.y, 0); m.material.color.copy(c).multiplyScalar(.16 + 3.5 * v); m.material.opacity = on ? cl(s.u / .15) : out; }); return sum / q.children.length; };
      const lit = put(g, s.i, 1) || 0, old = out > 0 ? put(before, s.i - 1, 0) : 0, c = hues[((s.i % 2) + 2) % 2], power = 3 + 28 * Math.max(lit, (old || 0) * out); lamps.forEach((l, j) => { l.color.copy(c); l.intensity = power * (j === 1 ? .8 : .65); }); pool.only(show); pool.get(s.i + 1, s);
      const e = eo(s.age / 1.6), side = i => (i % 2 ? 1 : -1) * .13; aim(C, 0, 0, 0, mix(12.5, 9.2, e), -.05, mix(side(s.i - 1), side(s.i), io(s.u / 1.7)));
    } };
  } };
