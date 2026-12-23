// Shared parts for every style: easing, text, materials, light, camera.
import * as T from 'three';
export { T };
export const FF = '-apple-system, "SF Pro Display", Inter, "Segoe UI", sans-serif';
export const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a, b, k) => a + (b - a) * k;
export const eo = x => (x = cl(x), x >= 1 ? 1 : 1 - 2 ** (-10 * x));              // arrivals
export const io = x => (x = cl(x), x * x * x * (x * (6 * x - 15) + 10));           // camera
export const sp = x => x <= 0 ? 0 : 1 - Math.exp(-7 * x) * Math.cos(10 * x);       // springs
export const hash = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
export const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
export const texture = c => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
export const std = o => new T.MeshPhysicalMaterial(o);
export const flat = o => new T.MeshBasicMaterial({ toneMapped: false, transparent: true, depthWrite: false, ...o });
export const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };

export function roundShape(w, h, r) {
  const s = new T.Shape(), x = -w / 2, y = -h / 2, q = Math.PI / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -q, 0);
  s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, q);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, q, 2 * q);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, 2 * q, 3 * q); return s;
}
export function slab(w, h, r, d, b = .03, shape = roundShape(w - 2 * b, h - 2 * b, Math.max(.001, r - b))) {
  const g = new T.ExtrudeGeometry(shape, { depth: d, bevelSize: b, bevelThickness: b, bevelSegments: 4, curveSegments: 16 });
  g.translate(0, 0, -d / 2); const u = g.attributes.uv, p = g.attributes.position;
  for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / w + .5, p.getY(i) / h + .5);
  return g;
}
export const shadow = m => { m.castShadow = m.receiveShadow = true; return m; };
export function sun(S, color, power, pos, ext = 8, size = 1024) {
  const l = new T.DirectionalLight(color, power); l.position.set(...pos); l.castShadow = true; l.shadow.mapSize.set(size, size);
  Object.assign(l.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: .1, far: 60 });
  l.shadow.radius = 6; l.shadow.bias = -.0006; l.shadow.normalBias = .02; S.add(l, l.target); return l;
}
export function studio(R, lights, base = 0x08080c) {
  const s = new T.Scene(); s.background = new T.Color(base);
  lights.forEach(([c, i, w, h, x, y, z]) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); });
  const g = new T.PMREMGenerator(R), rt = g.fromScene(s, .03); g.dispose(); s.children.forEach(m => { m.geometry.dispose(); m.material.dispose(); }); rt.texture.userData.release = () => rt.dispose(); return rt.texture;
}

// The camera looks at a point from a distance, with pitch and yaw.
export const FOV = 38, SPAN = 2 * Math.tan(FOV / 2 * Math.PI / 180);
export const aim = (C, x, y, z, d, p = 0, w = 0) => {
  d *= Math.max(1, 16 / 9 / C.aspect); // step back on narrow screens
  C.position.set(x + d * Math.sin(w) * Math.cos(p), y + d * Math.sin(p), z + d * Math.cos(w) * Math.cos(p)); C.lookAt(x, y, z);
};

// Wraps words to a width; shrinks the size when they need more rows than allowed.
const [, MG] = canvas(8, 8);
export function wrap(text, width, size, rows = 1, weight = 700, track = -.03) {
  const words = text.split(/\s+/).filter(Boolean); let px = size;
  for (let n = 0; n < 24; n++, px *= .93) {
    MG.font = `${weight} ${px}px ${FF}`; MG.letterSpacing = px * track + 'px';
    const sp = MG.measureText(' ').width, out = []; let row = 0, x = 0, bad = false, w = 0;
    for (const q of words) { const m = MG.measureText(q).width; if (m > width) bad = true; if (x > 0 && x + m > width) { row++; x = 0; } out.push({ q, x, row, w: m }); x += m + sp; w = Math.max(w, x - sp); }
    if ((!bad && row < rows) || n === 23) return { px, rows: row + 1, words: out, w };
  }
}
// One line of lyrics as word quads that share a single texture. Moving them costs almost nothing.
export class Line extends T.Group {
  constructor(text, { width = 6, size = .6, rows = 2, color = '#fff', weight = 750, lead = 1.12, align = 'left', res = 160, paint } = {}) {
    super(); const K = res / size, L = wrap(text, width * K, res, rows, weight), px = L.px, pad = Math.ceil(px * .16), rh = Math.ceil(px * 1.36);
    this.rows = L.rows; this.k = px / K; this.w = L.w / K; this.h = (L.rows - 1) * this.k * lead + this.k;
    let x = pad, y = 0; const W = Math.min(4096, Math.max(256, Math.ceil(Math.sqrt(L.words.reduce((a, q) => a + q.w + 2 * pad, 0) * rh) * 2, Math.max(...L.words.map(q => q.w)) + 3 * pad)));
    const W2 = Math.max(W, Math.ceil(Math.max(0, ...L.words.map(q => q.w)) + 3 * pad)), spots = L.words.map(q => { if (x + q.w + pad > W2) { x = pad; y += rh; } const s = [x, y]; x += q.w + 2 * pad; return s; });
    const [c, g] = canvas(W2, y + rh); g.font = `${weight} ${px}px ${FF}`; g.letterSpacing = px * -.03 + 'px'; g.fillStyle = color; g.textBaseline = 'alphabetic';
    this.tex = texture(c); const rowW = []; L.words.forEach(q => rowW[q.row] = q.x + q.w);
    L.words.forEach((q, i) => {
      const [sx, sy] = spots[i]; paint ? paint(g, q.q, sx, sy + px * 1.02, px) : g.fillText(q.q, sx, sy + px * 1.02);
      const qw = q.w + 2 * pad, geo = new T.PlaneGeometry(qw / K, rh / K), uv = geo.attributes.uv;
      for (let v = 0; v < 4; v++) uv.setXY(v, (sx - pad + uv.getX(v) * qw) / W2, 1 - (sy + (1 - uv.getY(v)) * rh) / c.height);
      const m = new T.Mesh(geo, flat({ map: this.tex })), off = align === 'center' ? (L.w - rowW[q.row]) / 2 : 0;
      m.userData = { x: (off + q.x + q.w / 2) / K, y: -q.row * this.k * lead, w: q.w / K, i }; m.position.set(m.userData.x, m.userData.y, 0); this.add(m);
    });
  }
  dispose() { this.tex.dispose(); this.children.forEach(m => { m.geometry.dispose(); m.material.dispose(); }); this.removeFromParent(); }
}
// Keeps the few things built per lyric line (textures, meshes) and prepares the next one early, so nothing hitches on a line change.
export class Pool {
  constructor(make, R, keep = 6) { this.make = make; this.R = R; this.keep = keep; this.m = new Map(); }
  get(i, s) {
    const line = s.lines[i]; if (!line) return null; const k = i + line.text; let v = this.m.get(k);
    if (!v) { v = this.make(line, i, s); this.m.set(k, v); (v.warm || (v.tex ? [v.tex] : [])).forEach(t => this.R.initTexture(t)); }
    else { this.m.delete(k); this.m.set(k, v); }
    while (this.m.size > this.keep) { const [a, b] = this.m.entries().next().value; b.dispose(); this.m.delete(a); }
    return v;
  }
  only(set) { for (const v of this.m.values()) (v.root || v).visible = set.includes(v); }
  dispose() { this.m.forEach(v => v.dispose()); this.m.clear(); }
}
// The main colour of a cover, as hue (0-360) and saturation (0-1).
export function tint(art) { const g = canvas(1, 1)[1]; g.drawImage(art, 0, 0, 1, 1); const d = g.getImageData(0, 0, 1, 1).data, o = {}; new T.Color(d[0] / 255, d[1] / 255, d[2] / 255).getHSL(o); return { h: Math.round(o.h * 360), s: o.s }; }
export function blurred(img, w = 64, h = 36, blur = 5) { const [c, g] = canvas(w, h); g.filter = `blur(${blur}px)`; const s = w * 1.3; g.drawImage(img, (w - s) / 2, (h - s) / 2, s, s); return c; }
