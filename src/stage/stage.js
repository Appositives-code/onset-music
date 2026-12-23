// The stage: one renderer, one style at a time, driven by the song position.
import { T, FOV, texture } from './kit.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { prepare, indexAt } from './song.js';
import messages from './styles/messages.js'; import maps from './styles/maps.js'; import record from './styles/record.js'; import labels from './styles/labels.js';
import alerts from './styles/alerts.js'; import island from './styles/island.js'; import ticket from './styles/ticket.js'; import search from './styles/search.js';
import board from './styles/board.js'; import receipt from './styles/receipt.js'; import watch from './styles/watch.js'; import neon from './styles/neon.js';
export const STYLES = [messages, maps, record, labels, alerts, island, ticket, search, board, receipt, watch, neon];
const FINISH = { uniforms: { tDiffuse: { value: null }, k: { value: .2 }, dim: { value: 1 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 v;uniform sampler2D tDiffuse;uniform float k,dim;void main(){vec3 c=texture2D(tDiffuse,v).rgb;float r=length((v-.5)*vec2(1.2,1.));c*=(1.-k*smoothstep(.4,.85,r))*dim;c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;gl_FragColor=vec4(c,1.);}` };
export class Stage {
  static styles = STYLES;
  constructor(host, { samples = 4, maxPixels = 3.7e6, now = () => new Date() } = {}) {
    this.host = host; this.maxPixels = maxPixels; this.scale = 1; this.now = now;
    const R = this.R = new T.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', alpha: false }); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.toneMapping = T.NeutralToneMapping; R.toneMappingExposure = 1.08; host.append(R.domElement);
    // The graphics chip can drop everything, for example after sleep. Build the scene again once it is back.
    R.domElement.addEventListener('webglcontextrestored', () => setTimeout(() => this.build(), 0));
    this.E = new EffectComposer(R, new T.WebGLRenderTarget(16, 16, { type: T.HalfFloatType, samples })); this.rp = new RenderPass(new T.Scene(), new T.Camera()); this.bl = new UnrealBloomPass(new T.Vector2(256, 256), .1, .6, 1.2); this.fin = new ShaderPass(FINISH); [this.rp, this.bl, new OutputPass(), this.fin].forEach(p => this.E.addPass(p));
    this.lines = []; this.song = {}; this.style = STYLES[0]; this.view = null; this.t0 = null; this.resize();
  }
  resize() {
    const w = Math.max(2, this.host.clientWidth), h = Math.max(2, this.host.clientHeight), want = Math.min(window.devicePixelRatio || 1, 2), r = Math.min(want, Math.sqrt(this.maxPixels / (w * h))) * this.scale;
    this.R.setPixelRatio(r); this.R.setSize(w, h); this.E.setPixelRatio(r); this.E.setSize(w, h); this.h = h * r; if (this.view) { this.view.C.aspect = w / h; this.view.C.updateProjectionMatrix(); } this.aspect = w / h; this.key = null;
  }
  setSong({ title = '', artist = '', duration = 0, lines = [], art }) { this.song = { title, artist, duration }; this.lines = prepare(lines, title, artist, duration); this.art = art; this.build(); }
  setStyle(id) { this.style = STYLES.find(s => s.id === id) || STYLES[0]; this.build(); }
  build() {
    this.drop(); if (!this.art || !this.lines.length) return; const S = new T.Scene(), C = new T.PerspectiveCamera(FOV, this.aspect, .1, 120);
    const v = this.style.build({ S, C, R: this.R, art: this.art, song: this.song, lines: this.lines, height: this.h, now: this.now }); this.view = { S, C, v }; this.t0 = null; this.key = null; this.rp.scene = S; this.rp.camera = C;
    this.bl.enabled = this.style.bloom > 0; this.bl.strength = this.style.bloom; this.fin.uniforms.k.value = this.style.vignette;
  }
  drop() {
    if (!this.view) return; const { S, v } = this.view; v.pool?.dispose(); v.extra?.forEach(e => e.dispose()); const seen = new Set(); S.traverse(o => { if (o.isLight) o.dispose(); o.geometry?.dispose(); [].concat(o.material || []).forEach(m => { if (seen.has(m)) return; seen.add(m); for (const k in m) if (m[k]?.isTexture) m[k].dispose(); for (const k in m.uniforms || {}) m.uniforms[k].value?.isTexture && m.uniforms[k].value.dispose(); m.dispose(); }); }); S.environment?.userData.release?.(); this.view = null;
  }
  // p: song position in seconds. age: seconds since the style appeared. Returns false when nothing changed and no frame was drawn.
  frame(p, { playing = true, age, dim = 1, force = false } = {}) {
    if (!this.view) return false; const n = performance.now() / 1000; if (this.t0 === null) this.t0 = n; age ??= n - this.t0; const i = Math.max(0, indexAt(this.lines, p)), cur = this.lines[i];
    const key = `${p.toFixed(4)} ${Math.min(age, 4).toFixed(3)} ${dim} ${this.h} ${Math.floor(n / 20)}`; if (!force && key === this.key) return false; this.key = key;
    this.fin.uniforms.dim.value = dim; this.view.v.draw({ p, i, u: Math.max(0, p - cur.start), cur, lines: this.lines, age, playing }); this.E.render(); return true;
  }
  dispose() { this.drop(); this.E.dispose(); this.R.dispose(); this.R.forceContextLoss(); this.R.domElement.remove(); }
}
