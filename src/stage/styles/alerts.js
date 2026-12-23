// A lock screen: every line arrives as a notification and pushes the older ones back.
import { T, FF, Line, Pool, canvas, texture, flat, slab, std, aim, cl, eo, io, mix, sp, blurred, rr, studio } from '../kit.js';
export default { id: 'alerts', name: 'Alerts', about: 'Each line lands as a notification under a big clock', bloom: 0, vignette: .3,
  build({ S, C, R, art, song, now }) {
    S.background = new T.Color(0); S.environment = studio(R, [['#ffffff', 5, 8, 2, 0, 7, 3], ['#ffffff', 2, 2, 8, -8, 1, 3]]); const bm = new T.MeshBasicMaterial({ map: texture(blurred(art, 96, 54, 9)), color: 0x9a9a9a }), b = new T.Mesh(new T.PlaneGeometry(40, 22.5), bm); b.position.z = -9; S.add(b);
    const W = 6.6, [ic, ig] = canvas(160, 160); rr(ig, 0, 0, 160, 160, 36); ig.clip(); ig.drawImage(art, 0, 0, 160, 160); const it = texture(ic); let clock, day, stamp = '';
    const glass = std({ color: 0xf4f4f7, roughness: .5, clearcoat: .4, transparent: true, opacity: .95, envMapIntensity: .5, emissive: 0xffffff, emissiveIntensity: .5 });
    const label = (t, o) => new Line(t, o), app = song.title ? (song.title.length > 34 ? song.title.slice(0, 33) + '…' : song.title) : 'Lyrics';
    const pool = new Pool(l => {
      const t = label(l.text, { width: W - 1.75, size: .4, rows: 3, weight: 650, color: '#111114' }), h = Math.max(1.16, .78 + t.rows * t.k * 1.12), root = new T.Group(), m = glass.clone(), body = new T.Mesh(slab(W, h, .36, .06, .02), m), icon = new T.Mesh(new T.PlaneGeometry(.72, .72), flat({ map: it })), a = label(app, { width: 4, size: .2, rows: 1, weight: 600, color: '#5c5c66' }), n = label('now', { width: 1, size: .2, rows: 1, weight: 500, color: '#7a7a84' });
      icon.position.set(-W / 2 + .62, 0, .06); a.position.set(-W / 2 + 1.2, h / 2 - .33, .06); n.position.set(W / 2 - .3 - n.w, h / 2 - .33, .06); t.position.set(-W / 2 + 1.2, h / 2 - .33 - .36 - t.k * .12, .06); root.add(body, icon, a, n, t); const mats = [icon, ...a.children, ...n.children, ...t.children].map(x => x.material);
      const top = [icon, ...a.children, ...n.children, ...t.children];
      return { root, h, t, order(k) { body.renderOrder = k; top.forEach(x => x.renderOrder = k + 1); }, warm: [t.tex, a.tex, n.tex], fade(o) { m.opacity = .95 * o; mats.forEach(x => x.opacity = o); }, dispose() { t.dispose(); a.dispose(); n.dispose(); icon.geometry.dispose(); icon.material.dispose(); body.geometry.dispose(); m.dispose(); root.removeFromParent(); } };
    }, R, 7);
    return { pool, extra: [it], draw(s) {
      const d = now(), st = d.getHours() + ':' + d.getMinutes(); if (st !== stamp) { stamp = st; clock?.dispose(); day?.dispose(); clock = label(d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }).replace(/\s?[AP]M/i, ''), { width: 9, size: 1.75, rows: 1, weight: 650, res: 300 }); day = label(d.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' }), { width: 9, size: .34, rows: 1, weight: 600 }); clock.position.set(-clock.w / 2, 1.55, -.6); day.position.set(-day.w / 2, 2.85, -.6); S.add(clock, day); }
      const e = eo(s.age / 1.3); clock.children.forEach(m => m.material.opacity = .95 * e); day.children.forEach(m => m.material.opacity = .9 * e); clock.position.z = day.position.z = mix(-3, -.6, e);
      const show = [], front = pool.get(s.i, s), base = .05; for (let k = 0; k < 4; k++) { const v = pool.get(s.i - k, s); if (!v) break; if (!v.root.parent) S.add(v.root); show.push(v); v.order(20 - k * 2); const age = k - 1 + (k ? io(s.u / .55) : 1);
        if (k === 0) { const a = sp(s.u * 1.15), q = eo(s.u / .5); v.root.position.set(0, mix(-3.6, base - v.h / 2, a), mix(1.6, .5, q)); v.root.rotation.x = mix(-.7, 0, q); v.root.scale.setScalar(1); v.fade(cl(s.u * 6)); }
        else { v.root.position.set(0, base - v.h / 2 - (front.h - v.h / 2 + .32 * v.h) * Math.min(1, age) - .42 * Math.max(0, age - 1), .5 - .55 * age); v.root.scale.setScalar(1 - .075 * age); v.root.rotation.x = 0; v.fade(cl(1.7 - .45 * age)); } }
      pool.only(show); pool.get(s.i + 1, s); aim(C, 0, .28, 0, mix(12, 9.4, e), mix(.25, -.05, e), mix(-.3, -.1, e));
    } };
  } };
