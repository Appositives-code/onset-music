// The room shared by Record and Labels: album-coloured backdrop, reflective floor, cover and record.
import { T, canvas, texture, std, slab, shadow, sun, studio, blurred, hash } from '../kit.js';
export const FLOOR = -1.95, SIZE = 3.4;
function vinyl(art) {
  const [c, g] = canvas(1024, 1024), m = 512; g.fillStyle = '#0b0b0e'; g.fillRect(0, 0, 1024, 1024);
  for (let r = 185, i = 0; r < 505; r += 2, i++) { g.strokeStyle = `rgba(255,255,255,${.02 + .1 * hash(i)})`; g.lineWidth = .8; g.beginPath(); g.arc(m, m, r, 0, 7); g.stroke(); }
  const q = g.createConicGradient(0, m, m); for (let i = 0; i <= 8; i++) q.addColorStop(i / 8, i % 4 === 1 ? '#ffffff50' : '#ffffff00');
  g.fillStyle = q; g.beginPath(); g.arc(m, m, 505, 0, 7); g.arc(m, m, 185, 0, 7, true); g.fill();
  g.save(); g.beginPath(); g.arc(m, m, 172, 0, 7); g.clip(); g.drawImage(art, m - 190, m - 190, 380, 380); g.restore();
  g.fillStyle = '#050507'; g.beginPath(); g.arc(m, m, 17, 0, 7); g.fill(); return c;
}
// The floor fades into the backdrop, so there is no hard horizon.
function fade() { const [c, g] = canvas(4, 256), l = g.createLinearGradient(0, 0, 0, 256); l.addColorStop(0, '#000'); l.addColorStop(.12, '#000'); l.addColorStop(.46, '#fff'); l.addColorStop(1, '#fff'); g.fillStyle = l; g.fillRect(0, 0, 4, 256); return new T.CanvasTexture(c); }
export function room(S, R, art) {
  S.background = new T.Color(0); S.environment = studio(R, [['#ffe6cc', 6, 6, 3, -6, 6, 5], ['#ffffff', 2.2, 2, 8, 8, 1, 2], ['#ffffff', 3, 8, 2, 0, 7, -5]]);
  const bm = new T.MeshBasicMaterial({ map: texture(blurred(art)) }), b = new T.Mesh(new T.PlaneGeometry(64, 36), bm); b.position.set(3, 0, -12); S.add(b);
  const ct = texture(art), vt = texture(vinyl(art)), cg = slab(SIZE, SIZE, .2, .12), dg = new T.CylinderGeometry(1.6, 1.6, .05, 96);
  const cm = [std({ map: ct, roughness: .32, clearcoat: 1, clearcoatRoughness: .08, envMapIntensity: .7 }), std({ color: 0x1c1418, metalness: .6, roughness: .3 })], dm = [std({ color: 0x111114, roughness: .3 }), std({ map: vt, roughness: .28, clearcoat: .8, clearcoatRoughness: .2 }), std({ color: 0x111114 })];
  const sets = [0, 1].map(i => {
    const G = new T.Group(); if (i) { G.scale.y = -1; G.position.y = 2 * FLOOR; } S.add(G);
    const P = new T.Group(), D = new T.Group(), d = shadow(new T.Mesh(dg, dm)); d.rotation.x = Math.PI / 2; D.add(d); D.position.z = -.14; P.add(shadow(new T.Mesh(cg, cm)), D); G.add(P); return { P, D };
  });
  const fm = std({ color: 0x0a070c, roughness: .3, transparent: true, depthWrite: false, opacity: .62, envMapIntensity: .35, alphaMap: fade() }), f = new T.Mesh(new T.PlaneGeometry(90, 30), fm); f.rotation.x = -Math.PI / 2; f.position.y = FLOOR; S.add(f);
  const l = sun(S, '#fff0e0', 2.7, [-4, 6, 7], 9);
  return { set(x, yaw, out, spin, lit) { sets.forEach(({ P, D }) => { P.position.x = x; P.rotation.y = yaw; D.position.x = out; D.rotation.z = -spin; }); bm.color.setScalar(.6 * lit); fm.envMapIntensity = .35 * lit; l.intensity = 1.1 + 1.6 * lit; } };
}
