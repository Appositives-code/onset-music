// The built-in demo song: original words and cover art, used by the website, the previews and the tests.
import { canvas, seeded } from './kit.js';
export const DEMO = { title: 'City Lights', artist: 'Singlight Demo', duration: 48, lines: [
  [2, 'are you still awake'], [5, 'always'], [7, 'then meet me in the city'], [10.5, 'follow the river'], [13, 'past the old town'], [16, "I'm already there"],
  [19.5, 'hold the night'], [22, 'a little longer'], [25, 'city lights are calling'], [27.5, 'every street is ours'], [30, 'nobody goes home'], [33, 'are you still awake'],
  [36.5, 'say it like you mean it and I will stay until the morning'], [41, 'always'], [44, '']] };
export function demoCover() {
  const [c, g] = canvas(1000, 1000), rnd = seeded(7); g.scale(1000 / 620, 1000 / 620);
  let l = g.createLinearGradient(0, 0, 620, 620); l.addColorStop(0, '#ffa25e'); l.addColorStop(.5, '#e23a6c'); l.addColorStop(1, '#35125f'); g.fillStyle = l; g.fillRect(0, 0, 620, 620);
  let r = g.createRadialGradient(310, 240, 60, 310, 240, 330); r.addColorStop(0, '#ffe2a0cc'); r.addColorStop(1, '#ffb06000'); g.fillStyle = r; g.fillRect(0, 0, 620, 620);
  r = g.createLinearGradient(0, 90, 0, 400); r.addColorStop(0, '#fff6da'); r.addColorStop(1, '#ff9f55'); g.fillStyle = r; g.beginPath(); g.arc(310, 250, 150, 0, 7); g.fill();
  for (let j = 0; j < 7; j++) {
    const q = g.createLinearGradient(0, 320 + j * 40, 0, 620); q.addColorStop(0, `rgb(${190 - j * 25},${50 - j * 5},${120 - j * 10})`); q.addColorStop(1, `rgb(${90 - j * 11},${20 - j * 2},${95 - j * 9})`);
    g.fillStyle = q; g.beginPath(); g.moveTo(0, 620); for (let x = 0; x <= 620; x += 4) g.lineTo(x, 325 + j * 42 + 34 * Math.sin(x / (85 + j * 13) + j * 1.9) + 9 * Math.sin(x / 27 + j * 2)); g.lineTo(620, 620); g.fill();
  }
  return c;
}
// Placeholder art for songs that have none.
export function blankCover(seed = 'x') {
  let h = 0; for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) % 360; const [c, g] = canvas(800, 800);
  const l = g.createLinearGradient(0, 0, 800, 800); l.addColorStop(0, `hsl(${h} 62% 58%)`); l.addColorStop(1, `hsl(${(h + 55) % 360} 58% 24%)`); g.fillStyle = l; g.fillRect(0, 0, 800, 800);
  for (let i = 0; i < 5; i++) { g.fillStyle = `hsl(${(h + i * 14) % 360} 70% ${66 - i * 9}% / .5)`; g.beginPath(); g.arc(400, 400 + i * 70, 330 - i * 58, 0, 7); g.fill(); }
  return c;
}
