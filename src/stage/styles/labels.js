import { T, Line, Pool, aim, cl, eo, io, mix, std, slab, shadow } from '../kit.js';
import { room } from './room.js';
export default { id: 'labels', name: 'Labels', about: 'Lines land on bold black strips, one per lyric', bloom: .06, vignette: .16,
  build({ S, C, R, art }) {
    const Q = room(S, R, art), s0 = new T.Shape(); [[0, -14], [34, -14], [34, 14], [0, 14], [0, .5], [-.62, 0], [0, -.5]].forEach(([x, y], i) => i ? s0.lineTo(x, y) : s0.moveTo(x, y));
    const P = new T.Group(), pn = shadow(new T.Mesh(new T.ExtrudeGeometry(s0, { depth: .25, bevelSize: .025, bevelThickness: .025, bevelSegments: 3 }), std({ color: 0xdfe8f4, roughness: .85, envMapIntensity: .4, emissive: 0xf2f6ff, emissiveIntensity: .3, transparent: true, depthTest: false }))); pn.position.z = -.05; pn.renderOrder = 5; P.add(pn); S.add(P);
    const mat = std({ color: 0x070708, roughness: .3, clearcoat: .6, clearcoatRoughness: .2, envMapIntensity: .4, transparent: true });
    const pool = new Pool(l => {
      let t = new Line(l.text, { width: 4.75, size: .46, rows: 1, weight: 700 }); if (t.k < .34) { t.dispose(); t = new Line(l.text, { width: 5, size: .4, rows: 2, weight: 700 }); } const two = t.rows > 1, w = t.w + .6, h = .84, root = new T.Group(); if (two) t.scale.setScalar(Math.min(1, .68 / t.h)); const W = two ? t.w * t.scale.x + .6 : w;
      const b = shadow(new T.Mesh(slab(W, h, .05, .16, .02), mat)); b.geometry.translate(W / 2, 0, 0); b.renderOrder = 6; t.children.forEach(m => m.renderOrder = 7); t.position.set(.29, two ? (t.rows - 1) * t.k * .56 * t.scale.x - .02 : -.03, .125); root.add(b, t);
      return { root, b, t, tex: t.tex, dispose() { t.dispose(); b.geometry.dispose(); root.removeFromParent(); } };
    }, R, 11);
    // Lines are shown four at a time. Rests and the title do not use a strip.
    const page = s => { let g = [], all = []; s.lines.forEach(l => { if (l.rest || l.intro) return; g.push(l.i); if (g.length === 4) { all.push(g); g = []; } }); if (g.length) all.push(g); return all; };
    let key, pages; return { pool, draw(s) {
      if (key !== s.lines) { key = s.lines; pages = page(s); }
      const a = s.age, e = 1 - (1 - cl((a - .5) / .95)) ** 3, px = mix(16, 2.15, e), k = io((a - .5) / 1.2);
      Q.set(Math.min(0, px - .62 - .13 - 1.7), mix(-1.3, .22, 1 - (1 - cl(a / .8)) ** 3), 0, 0, io(a / .8)); P.position.x = px; aim(C, mix(0, 4.1, k), 0, 0, mix(7.4, 8.7, k), 0, mix(-.08, .07, k));
      let n = 0; while (n + 1 < pages.length && pages[n + 1][0] <= s.i) n++; const show = [];
      [n - 1, n].forEach(q => { const pg = pages[q]; if (!pg) return; const out = q < n ? cl((s.p - s.lines[pages[n][0]].start) / .3) : 0; if (out >= 1) return;
        pg.forEach((i, r) => { if (i > s.i) return; const v = pool.get(i, s), l = s.lines[i], u = Math.min(s.p - l.start, a - 1.3 - r * .12); if (u < 0) return; if (!v.root.parent) P.add(v.root); show.push(v);
          const c = 1 - (1 - cl(u / .22)) ** 3; v.root.position.set(.95 + 9 * out * out, 1.62 - r * 1.08, mix(1.5, .3, c)); v.root.rotation.y = mix(-.3, 0, c); v.b.scale.x = Math.max(.02, eo(u / .4));
          v.t.children.forEach((m, j) => { const x = eo((u - .08 - Math.min(l.words[j], .1 * j + .3)) / .45); m.position.x = m.userData.x + mix(.4, 0, x); m.material.opacity = x * (i === s.i ? 1 : .92); }); }); });
      pool.only(show); const nx = pages.flat().find(i => i > s.i); if (nx !== undefined && s.lines[nx].start - s.p < 2) pool.get(nx, s);
    } };
  } };
