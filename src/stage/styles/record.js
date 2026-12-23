import { Line, Pool, aim, cl, eo, io, mix } from '../kit.js';
import { room } from './room.js';
export default { id: 'record', name: 'Record', about: 'Your album cover and a spinning record over a glass floor', bloom: .1, vignette: .2,
  build({ S, C, R, art }) {
    const Q = room(S, R, art), pool = new Pool((l) => new Line(l.text, { width: 5.2, size: .72, rows: 3 }), R);
    return { pool, draw(s) {
      const a = s.age, e = 1 - (1 - cl(a / .9)) ** 3, k = io((a - .7) / 1.4), out = io((a - 1.1) / 1);
      Q.set(0, mix(-1.45, .22, e), 1.3 * out, s.p * 3.49 % (Math.PI * 2), io(a / 1));
      aim(C, mix(0, 2.85, k), mix(0, .1, k), 0, mix(6.9, 9.7, k), .05 * k, mix(.14, -.08, k));
      const show = []; for (const i of [s.i - 1, s.i]) {
        const g = pool.get(i, s); if (!g) continue; const cur = i === s.i, l = s.lines[i], u = cur ? s.u : 9, o = cur ? 0 : cl(s.u / .2); if (o >= 1) continue;
        if (!g.parent) S.add(g); show.push(g); g.position.set(2.75, (g.rows - 1) * g.k * .56 - .08, .5);
        g.children.forEach((m, j) => { const v = eo((u - .14 - l.words[j]) / .6) * (a > 1.2 ? 1 : cl((a - .9) * 4)); m.position.set(m.userData.x - .45 * o * o, m.userData.y + mix(-.5, 0, v) + .1 * o, mix(1, 0, v)); m.rotation.x = mix(-1.2, 0, v); m.material.opacity = cl(v * 1.3 - .2) * (1 - o) * (l.rest || l.intro ? .75 : 1); });
      } pool.only(show); pool.get(s.i + 1, s);
    } };
  } };
