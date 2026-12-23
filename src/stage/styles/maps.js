import { T, Line, Pool, aim, cl, eo, io, mix, sp, std, slab, shadow, sun, studio, texture, hash } from '../kit.js';
import { city } from './city.js';
const W = 7.2, H = 4.72, AREAS = ['North District', 'Old Town', 'Harbor Side', 'Riverside', 'Garden Quarter', 'Union Square', 'West End', 'Station Hill'];
const spot = i => i < 0 ? [2048, 2048, 0, -.5] : [1150 + hash(i) * 1800, 1150 + hash(i + 50) * 1800, (hash(i + 90) - .5) * .9, (hash(i + 130) - .5) * 5];
export default { id: 'maps', name: 'Maps', about: 'A night map that travels to a new place on every line', bloom: 0, vignette: .12,
  build({ S, C, R, song }) {
    S.background = new T.Color(0x030406); S.environment = studio(R, [['#ffffff', 4, 9, 3, -5, 7, 4], ['#cfe0ff', 2.5, 3, 8, 8, 1, 3]]); sun(S, '#ffffff', 1.6, [-3, 6, 8], 7);
    const map = texture(city()); map.wrapS = map.wrapT = T.ClampToEdgeWrapping; const U = { map: { value: map }, c: { value: new T.Vector2() }, z: { value: 1 }, r: { value: 0 }, b: { value: 0 }, on: { value: 0 }, f: { value: .3 } };
    const face = new T.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 v;uniform sampler2D map;uniform vec2 c;uniform float z,r,b,on,f;
      void main(){vec2 q=(v-vec2(.5,.57))*vec2(2048.,1342.);float s=sin(r),k=cos(r);vec2 m=(c+mat2(k,s,-s,k)*vec2(q.x,-q.y)/z)/4096.;m.y=1.-m.y;
      float g=smoothstep(f+.04,f-.03,v.y);vec3 a=texture2D(map,m).rgb;if(g>0.){vec3 h=vec3(0.);for(int i=0;i<9;i++){vec2 o=vec2(float(i%3)-1.,float(i/3)-1.)*.006/z;h+=textureLod(map,m+o,5.2).rgb;}a=mix(a,h/9.,g);}
      float t=atan(q.y,q.x)-b;t=abs(mod(t+3.14159,6.28318)-3.14159);float w=fwidth(q.x)/max(60.,length(q))*1.2;vec3 beam=vec3(.003,.122,.823);a=mix(a,mix(beam,a,.35*g),smoothstep(.27+w,.27-w,t)*on);
      a=mix(a,vec3(.061,.08,.138),.72*g);gl_FragColor=vec4(a,1.);}` });
    const G = new T.Group(); S.add(G); G.add(shadow(new T.Mesh(slab(W, H, .61, .2, .03), [face, std({ color: 0x59627a, metalness: .5, roughness: .35 })])));
    const D = new T.Group(); D.position.set(0, H * .07, .14); G.add(D); const disc = (r, z, m) => { const q = shadow(new T.Mesh(new T.CylinderGeometry(r, r, .08, 96), m)); q.rotation.x = Math.PI / 2; q.position.z = z; D.add(q); };
    disc(.52, 0, std({ color: 0x222222, emissive: 0xffffff, emissiveIntensity: .95, roughness: 1, specularIntensity: 0 })); disc(.4, .03, std({ color: 0x03204d, emissive: 0x0a5fe6, emissiveIntensity: 1, roughness: 1, specularIntensity: 0, envMapIntensity: 0 }));
    const at = (l, x, y) => { l.position.set(x, y, .14); G.add(l); return l; }, cut = (s, n) => s.length > n ? s.slice(0, n - 1).trim() + '…' : s;
    const sub = at(new Line(cut([song.title, song.artist].filter(Boolean).join('  ·  ') || ' ', 60), { width: 6.3, size: .19, rows: 1, weight: 500, color: '#d3d9e6' }), -W / 2 + .42, -H / 2 + .33);
    const names = AREAS.map(n => { const l = at(new Line(n, { width: 5, size: .21, rows: 1, weight: 700 }), 0, H / 2 - .5); l.position.x = -l.w / 2; return l; });
    const pool = new Pool(l => new Line(l.text, { width: 6.35, size: .62, rows: 2, weight: 720, lead: 1.06 }), R);
    return { pool, extra: [sub, ...names], draw(s) {
      const e = eo(s.age / 1.5), a = spot(s.i - 1), b = spot(s.i), L = Math.min(1.5, s.cur.dur * .7), m = io(s.u / L), lift = Math.sin(m * Math.PI) * (s.i > 0 ? 1 : 0);
      let db = b[3] - a[3]; U.c.value.set(mix(a[0], b[0], m), mix(a[1], b[1], m)); U.r.value = mix(a[2], b[2], m); U.z.value = 1.12 - .42 * lift; U.b.value = a[3] + db * io((s.u - .15) / L); U.on.value = cl((s.age - .4) * 2); const tall = i => (pool.get(i, s)?.rows || 1) > 1 ? .43 : .3; U.f.value = mix(tall(s.i - 1), tall(s.i), io(s.u / .5));
      D.position.z = .14 + .2 * lift; D.scale.setScalar(Math.max(.001, sp((s.age - .3) * 1.2)) * (1 + .12 * lift));
      names.forEach((n, i) => { const now = ((s.i + 8) % 8) === i, was = ((s.i + 7) % 8) === i, o = now ? cl((m - .7) * 4) : was ? cl(1 - m * 4) : 0; n.visible = o > .01; n.children.forEach(q => q.material.opacity = o); });
      const show = []; for (const i of [s.i - 1, s.i]) { const g = pool.get(i, s); if (!g) continue; const cur = i === s.i, l = s.lines[i], o = cur ? 0 : cl(s.u / .2); if (o >= 1) continue; if (!g.parent) G.add(g); show.push(g);
        g.position.set(-W / 2 + .4, -H / 2 + .82 + (g.rows - 1) * g.k * 1.06, .145); g.children.forEach((q, j) => { const v = cur ? eo((s.u - l.words[j]) / .55) : 1; q.position.y = q.userData.y + mix(-.3, 0, v) + .12 * o; q.material.opacity = cl(v * 1.4 - .3) * (1 - o); }); }
      pool.only(show); pool.get(s.i + 1, s);
      const side = i => (i % 2 ? 1 : -1) * (.12 + .1 * hash(i + 7)), y = mix(side(s.i - 1), side(s.i), io(s.u / Math.max(1.6, L)));
      G.rotation.set(mix(-1.1, 0, e), mix(1, 0, e), mix(-.2, 0, e)); aim(C, 0, 0, .1, mix(12, 8.2, e) + .35 * lift, -.09, y);
    } };
  } };
