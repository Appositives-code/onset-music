const fs = require('fs'), path = require('path');
const DEFAULTS = { style: 'messages', shuffle: false, on: true, display: 'primary', fps: 60, quality: 'balanced', dim: 0, stopped: 'wallpaper', login: false, welcomed: false, offsets: {} };
const OK = {
  style: v => typeof v === 'string' && /^[a-z]{2,20}$/.test(v), shuffle: v => typeof v === 'boolean', on: v => typeof v === 'boolean', login: v => typeof v === 'boolean', welcomed: v => typeof v === 'boolean',
  display: v => v === 'primary' || v === 'all' || /^\d+$/.test(v), fps: v => v === 30 || v === 60, quality: v => ['light', 'balanced', 'best'].includes(v), dim: v => typeof v === 'number' && v >= 0 && v <= .7, stopped: v => ['wallpaper', 'keep'].includes(v), offsets: v => !!v && typeof v === 'object' && !Array.isArray(v),
};
class Settings {
  constructor(file) { this.file = file; let s = {}; try { s = JSON.parse(fs.readFileSync(file, 'utf8')); } catch {} this.v = { ...DEFAULTS }; for (const k in OK) if (k in s && OK[k](s[k])) this.v[k] = s[k]; }
  set(k, v) { if (!OK[k] || !OK[k](v)) return false; this.v[k] = v; this.save(); return true; }
  offset(song) { return this.v.offsets[song] || 0; }
  setOffset(song, x) { const o = { ...this.v.offsets }; delete o[song]; x = Math.round(Math.max(-10, Math.min(10, x)) * 10) / 10; if (x) o[song] = x; const keys = Object.keys(o); while (keys.length > 500) delete o[keys.shift()]; this.v.offsets = o; this.save(); return x; }
  save() { try { fs.mkdirSync(path.dirname(this.file), { recursive: true }); fs.writeFileSync(this.file + '.tmp', JSON.stringify(this.v)); fs.renameSync(this.file + '.tmp', this.file); } catch (e) { console.error('settings:', e.message); } }
}
module.exports = { Settings, DEFAULTS };
