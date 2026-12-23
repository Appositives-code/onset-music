// Used by the tests and the preview pictures: draws any style at any moment.
import { Stage, STYLES } from './stage.js'; import { DEMO, demoCover } from './demo.js';
window.lab = async (o = {}) => { await document.fonts.load('700 40px Inter'); const s = new Stage(document.getElementById('stage'), { now: () => new Date(2026, 5, 9, 9, 41), ...o }); s.setSong({ ...DEMO, ...o.song, art: demoCover() }); window.stage = s; return STYLES.map(x => x.id); };
