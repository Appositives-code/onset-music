// A black pill that grows and shrinks around every line.
import { T, Line, Pool, texture, flat, aim, cl, eo, io, mix, sp, blurred, canvas, rr, hash } from '../kit.js';
export default { id: 'island', name: 'Island', about: 'A black pill that stretches around each line', bloom: .12, vignette: .3,
  build({ S, C, R, art }) {
    S.background = new T.Color(0); const U = { size: { value: new T.Vector2(4, 1.3) }, col: { value: new T.Color(1, 1, 1) }, bg: { value: texture(blurred(art, 96, 54, 10)) }, lit: { value: 0 }, asp: { value: 1.7 } };
    // Backdrop with a soft shadow and the pill, drawn in one pass.
    const back = new T.Mesh(new T.PlaneGeometry(36, 20.25), new T.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec2 v,w;void main(){w=uv;v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 v,w;uniform vec2 size;uniform sampler2D bg;uniform float lit;
      float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
      void main(){vec3 c=texture2D(bg,(w-.5)*1.7+.5).rgb*.62*lit;float r=min(size.y*.5,.78),d=box(v,size*.5,r),s=box(v+vec2(0.,.34),size*.5-.1,r);c*=1.-.62*exp(-max(s,0.)*1.5)*step(0.,d);float a=fwidth(d);
      vec3 p=vec3(.0012)+vec3(.05)*smoothstep(-.05,0.,d)*smoothstep(-size.y,size.y,v.y*2.);c=mix(c,p,smoothstep(a,-a,d));gl_FragColor=vec4(c,1.);}` })); S.add(back);
    const [ac, ag] = canvas(256, 256); rr(ag, 0, 0, 256, 256, 62); ag.clip(); ag.drawImage(art, 0, 0, 256, 256); const cov = new T.Mesh(new T.PlaneGeometry(.86, .86), flat({ map: texture(ac) })); cov.position.z = .02; S.add(cov);
    const bars = [...Array(5)].map(() => { const m = new T.Mesh(new T.PlaneGeometry(.075, 1), flat({ color: 0xffffff })); m.position.z = .02; S.add(m); return m; });
    const pal = canvas(1, 1)[1]; pal.drawImage(art, 0, 0, 1, 1); const px = pal.getImageData(0, 0, 1, 1).data, hs = {}; const col = new T.Color(px[0] / 255, px[1] / 255, px[2] / 255); col.getHSL(hs); col.setHSL(hs.h, Math.max(.55, hs.s), .64); bars.forEach(b => b.material.color.copy(col).convertSRGBToLinear());
    const pool = new Pool(l => new Line(l.text, { width: 7.4, size: .74, rows: 2, weight: 680 }), R), dim = g => [g.w + 3.15, Math.max(1.5, .72 + g.rows * g.k * 1.14)];
    return { pool, draw(s) {
      const g = pool.get(s.i, s), h = pool.get(s.i - 1, s), A = h ? dim(h) : [1.5, 1.5], B = dim(g), e = eo(s.age / .8), k = s.i > 0 ? sp(s.u * 1.25) : sp(s.u * 1.1), w = Math.max(1.5, mix(A[0], B[0], k)) * mix(.3, 1, e), t = Math.max(1.4, mix(A[1], B[1], k)); U.size.value.set(w, t); U.lit.value = io(s.age / 1);
      cov.position.x = -w / 2 + .8; cov.material.opacity = cl((w - 2.4) * 2); bars.forEach((b, j) => { const n = s.playing === false ? .12 : .16 + .5 * Math.abs(Math.sin(s.p * (5.1 + j * 1.3) + j * 1.9)) * (.55 + .45 * Math.sin(s.p * 2.1 + j)); b.scale.y = Math.max(.1, n); b.position.x = w / 2 - .95 + j * .13; b.material.opacity = cov.material.opacity; });
      const show = []; [[h, s.i - 1, 0], [g, s.i, 1]].forEach(([q, i, on]) => { if (!q) return; const o = on ? 0 : cl(s.u / .16); if (o >= 1) return; if (!q.parent) S.add(q); show.push(q); const l = s.lines[i], x0 = -w / 2 + 1.55; q.position.set(x0, (q.rows - 1) * q.k * .56 - .02, .03); q.scale.setScalar(1);
        q.children.forEach((m, j) => { const v = on ? eo((s.u - .06 - l.words[j]) / .5) : 1; m.position.set(m.userData.x + mix(.25, 0, v), m.userData.y - .15 * o, 0); const over = x0 + m.position.x + m.userData.w / 2 - (w / 2 - 1.2); m.material.opacity = (on ? v : 1 - o) * cl(1 - over * 3); }); });
      pool.only(show); pool.get(s.i + 1, s); aim(C, 0, 0, 0, mix(13, 11, e), 0, 0);
    } };
  } };
