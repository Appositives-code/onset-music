// A split-flap departure board. Every letter turns over by itself, all worked out on the graphics chip.
import { T, FF, Line, canvas, texture, std, slab, shadow, sun, studio, blurred, aim, eo, io, mix, hash } from '../kit.js';
const CW = .5, CH = .8, GX = .045, GY = .13;
const split = (text, cols) => { const rows = []; let row = []; text.toLocaleUpperCase().split(/\s+/).filter(Boolean).forEach(w => { let c = Array.from(w); while (c.length > cols) { if (row.length) { rows.push(row); row = []; } rows.push(c.slice(0, cols)); c = c.slice(cols); } if (row.length && row.length + 1 + c.length > cols) { rows.push(row); row = c; } else row = row.length ? [...row, ' ', ...c] : c; }); if (row.length) rows.push(row); return rows; };
export default { id: 'board', name: 'Board', about: 'A departure board that flips every letter into place', bloom: 0, vignette: .3,
  build({ S, C, R, art, song, lines }) {
    const [cols, rows] = [[16, 3], [20, 4], [26, 5], [32, 6]].find(([c, r]) => lines.every(l => split(l.text, c).length <= r)) || [32, 6], N = cols * rows;
    S.background = new T.Color(0); S.environment = studio(R, [['#ffffff', 5, 9, 2.5, -2, 7, 4], ['#ffe2c0', 2, 2, 8, 8, 1, 3]]); const bg = new T.Mesh(new T.PlaneGeometry(46, 26), new T.MeshBasicMaterial({ map: texture(blurred(art, 96, 54, 9)), color: 0xb4b4b4 })); bg.position.z = -8; S.add(bg); sun(S, '#fff3e2', 1.6, [-4, 7, 8], 8);
    // Every letter used in this song, drawn once.
    const set = [...new Set([' ', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ', ...lines.flatMap(l => Array.from(l.text.toLocaleUpperCase())).filter(c => c.trim())])].slice(0, 560), idx = new Map(set.map((c, i) => [c, i])), gr = Math.ceil(set.length / 20), [c, g] = canvas(1920, gr * 148);
    g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `640 128px ${FF}`; set.forEach((ch, i) => g.fillText(ch, i % 20 * 96 + 48, (i / 20 | 0) * 148 + 119, 92)); const atlas = texture(c); atlas.colorSpace = T.NoColorSpace; R.initTexture(atlas);
    const W = cols * (CW + GX) + .7, H = rows * (CH + GY) + 1.25, k = 10.9 / W, G = new T.Group(); G.scale.setScalar(k); S.add(G); const box = shadow(new T.Mesh(slab(W, H, .16, .5, .04), std({ color: 0x34363c, metalness: .5, roughness: .38, envMapIntensity: 1.1 }))); box.position.z = -.3; G.add(box);
    const well = new T.Mesh(new T.PlaneGeometry(W - .5, rows * (CH + GY) + .12), std({ color: 0x050506, roughness: .9, envMapIntensity: .2 })); well.position.set(0, -.28, -.005); G.add(well);
    const quad = new T.PlaneGeometry(1, 1); quad.translate(0, .5, 0); const geo = new T.InstancedBufferGeometry(); geo.index = quad.index; geo.setAttribute('position', quad.attributes.position); geo.instanceCount = N * 3;
    const cell = new Float32Array(N * 9), an = new T.InstancedBufferAttribute(new Float32Array(N * 12), 4); for (let i = 0; i < N * 3; i++) { const n = i / 3 | 0; cell.set([((n % cols) - (cols - 1) / 2) * (CW + GX), ((rows - 1) / 2 - (n / cols | 0)) * (CH + GY) - .28, i % 3], i * 3); } geo.setAttribute('cell', new T.InstancedBufferAttribute(cell, 3)); geo.setAttribute('an', an);
    const U = { map: { value: atlas }, u: { value: 0 }, d: { value: .058 }, n: { value: Math.min(set.length, 27) }, gr: { value: gr } };
    const flaps = new T.Mesh(geo, new T.ShaderMaterial({ uniforms: U, side: T.DoubleSide, vertexShader: `attribute vec3 cell;attribute vec4 an;uniform float u,d,n;varying vec2 q;varying float ch,sh;
      float pick(float k){if(k<.5)return an.x;if(k>an.w-.5)return an.y;return 1.+floor(fract(sin(dot(vec2(k,cell.x*7.3+cell.y*3.1),vec2(12.99,78.23)))*43758.5)*(n-1.));}
      void main(){float t=clamp((u-an.z)/d,0.,an.w),k=min(floor(t),an.w),f=t>=an.w?0.:fract(t);f=f*f*(3.-2.*f);float a=pick(k),b=pick(min(k+1.,an.w)),y=position.y*.982+.018,h=${(CH / 2).toFixed(3)};vec3 p=vec3(position.x*${CW.toFixed(3)},0.,0.);
      if(cell.z<.5){p.y=y*h;ch=b;q=vec2(position.x+.5,.5+y*.5);sh=mix(.55,1.,smoothstep(0.,.8,f+step(f,0.)));}else if(cell.z<1.5){p.y=-y*h;ch=a;q=vec2(position.x+.5,.5-y*.5);sh=1.;}
      else{float w=f*3.14159265;p.y=cos(w)*y*h;p.z=.006+sin(w)*y*h;bool fr=f<.5;ch=fr?a:b;q=vec2(position.x+.5,fr?.5+y*.5:.5-y*.5);sh=mix(1.,fr?.35:1.5,sin(w));}
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p+vec3(cell.xy,0.),1.);}`, fragmentShader: `uniform sampler2D map;uniform float gr;varying vec2 q;varying float ch,sh;
      void main(){vec2 e=abs(q-.5)*vec2(${CW.toFixed(3)},${CH.toFixed(3)}),b=vec2(${(CW / 2 - .035).toFixed(3)},${(CH / 2 - .035).toFixed(3)});if(length(max(e-b,0.))>.035)discard;float c=floor(ch+.5);vec2 o=vec2(mod(c,20.),floor(c/20.));vec2 m=(o+vec2(.02+.96*q.x,1.-q.y))/vec2(20.,gr);m.y=1.-m.y;
      float t=texture2D(map,m).r;vec3 f=mix(vec3(.021,.022,.025),vec3(.062,.064,.07),q.y>.5?q.y:q.y*.8);gl_FragColor=vec4(mix(f,vec3(1.,.97,.88),t)*sh,1.);}` })); flaps.frustumCulled = false; G.add(flaps);
    const cut = (s, n) => s.length > n ? s.slice(0, n - 1).trim() + '…' : s, head = new Line(cut([song.title, song.artist].filter(Boolean).join('  ·  ') || 'Lyrics', 48), { width: W - 1, size: .3, rows: 1, weight: 600, color: '#ffc04a' }); head.position.set(-W / 2 + .38, H / 2 - .48, .03); G.add(head);
    const layout = i => { const o = new Array(N).fill(0), l = lines[i]; if (l) { const r = split(l.text, cols).slice(0, rows), top = (rows - r.length) >> 1; r.forEach((w, y) => w.forEach((ch, x) => { o[(top + y) * cols + x] = idx.get(ch) ?? 0; })); } return o; };
    let at = null; return { extra: [head], draw(s) {
      if (at !== s.i) { at = s.i; const a = layout(s.i - 1), b = layout(s.i), fast = Math.min(1, s.cur.dur / 1.6); for (let n = 0; n < N; n++) { const x = n % cols, y = n / cols | 0, st = a[n] === b[n] ? 0 : 3 + Math.floor(hash(n * 3 + s.i) * 4); for (let j = 0; j < 3; j++) an.setXYZW(n * 3 + j, a[n], b[n], (x * .017 + y * .05) * fast, st); } an.needsUpdate = true; U.d.value = .058 * fast; }
      U.u.value = Math.min(s.u, Math.max(0, s.age - .35)); const e = eo(s.age / 1.4), side = i => (i % 2 ? 1 : -1) * .11; G.rotation.set(mix(-.8, 0, e), mix(.6, 0, e), 0); aim(C, 0, 0, 0, mix(13, 9.7, e), .04, mix(side(s.i - 1), side(s.i), io(s.u / 1.4)));
    } };
  } };
