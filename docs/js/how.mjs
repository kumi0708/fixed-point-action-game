import { RUN, toPixel, quantize, jumpArc } from './core.mjs';
import { drawHero } from './art.mjs';
import { $, tr, onLang } from './dom.mjs';
let on = false, t = 0, last = 0, acc = 0, split = 96, word = RUN, wb = 8, amp = 48;
const INK = '#17133b', C1 = '#57f0ff', Y = '#ffe94a', P = '#ff79d2', D = '#6f7fd0';
const ctx = id => { const c = $(id), g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); g.imageSmoothingEnabled = false; return [g, c.width, c.height]; };
const text = (g, s, x, y, c = '#fff', size = 16, al = 'left') => { g.font = `${size}px DotGothic16, sans-serif`; g.textAlign = al; g.fillStyle = c; g.fillText(s, x, y); };
function drawSplit() {
  const [g, w] = ctx('how-split'), n = 16, k = 15, x0 = (w - n * k) / 2, y0 = 14;
  for (let i = 0; i < 256; i++) { const x = x0 + (i & 15) * k, y = y0 + (i >> 4) * k; g.fillStyle = i < split ? (i === split - 1 ? '#fff' : C1) : '#272468'; g.fillRect(x, y, k - 1, k - 1); }
  text(g, `${split} / 256 = ${(split / 256).toFixed(3)} px`, w / 2, 280, Y, 22, 'center');
}
function drawAdd() {
  const [g, w, h] = ctx('how-add'), f = (t / 40 | 0) % 8, prog = Math.min(1, (t % 40) / 14), prev = Math.max(0, f - 1) * RUN, v = Math.round(f ? prev + RUN * prog : 0), k = 34, x0 = 28, y = 128;
  for (let i = 0; i < 10; i++) { g.fillStyle = i === toPixel(v) ? '#3c378f' : '#211e58'; g.fillRect(x0 + i * k, y, k - 2, 34); text(g, i, x0 + i * k + 16, y + 54, D, 14, 'center'); }
  const X = x0 + v / 256 * k; g.fillStyle = C1; g.fillRect(x0 + toPixel(v) * k, y + 26, (v & 255) / 256 * (k - 2), 8); g.fillStyle = Y; g.fillRect(X - 1, y - 8, 3, 46);
  g.save(); g.translate(x0 + toPixel(v) * k + 16, y); g.scale(3, 3); drawHero(g, prog < 1 ? 'run' : 'idle', prog < 1 ? (t >> 2) & 7 : 0, 0, 0); g.restore();
  text(g, tr(`${f}フレーム目`, `Frame ${f}`), 20, 28, '#fff', 18); text(g, `352 × ${f} = ${f * RUN}`, w - 20, 28, Y, 18, 'right'); text(g, tr('水色が端数。溜まると次の1ピクセルになる', 'Cyan is the fraction: it fills up, then carries'), w / 2, h - 12, C1, 14, 'center');
}
function drawShift() {
  const [g, w] = ctx('how-shift'), x0 = 12, k = 21; text(g, tr('整数部', 'whole pixels'), x0 + 4 * k, 24, Y, 16, 'center'); text(g, tr('端数', 'fraction'), x0 + 12 * k + 4, 24, C1, 16, 'center');
  for (let i = 0; i < 16; i++) { const b = word >> (15 - i) & 1, lo = i > 7, x = x0 + i * k + (lo ? 6 : 0); g.fillStyle = b ? lo ? C1 : Y : '#272468'; g.fillRect(x, 36, k - 3, 38); text(g, b, x + 9, 62, b ? INK : D, 18, 'center'); }
  text(g, '↓  >> 8', x0 + 4 * k, 106, '#fff', 18, 'center'); text(g, '↓  & 255', x0 + 12 * k + 6, 106, '#fff', 18, 'center'); text(g, word >> 8, x0 + 4 * k, 152, Y, 40, 'center'); text(g, word & 255, x0 + 12 * k + 6, 152, C1, 40, 'center');
  text(g, `${word} = ${word >> 8} + ${word & 255}/256 px`, w / 2, 192, '#fff', 18, 'center');
}
const arc = jumpArc({ jump: 1248, gravity: 64 });
function drawGravity() {
  const [g, w, h] = ctx('how-gravity'), f = Math.min(arc.length - 1, t % 70), v = f < arc.length - 1 ? -1248 + 64 * f : 0, k = 3, y0 = h - 30; g.fillStyle = '#3c378f'; g.fillRect(0, y0, w, 30); g.fillStyle = C1; g.fillRect(0, y0, w, 3);
  arc.forEach((y, i) => { g.globalAlpha = i <= f ? 1 : .25; g.fillStyle = Y; g.fillRect(30 + i * 4.8, y0 - 26 + y / 256 * k, 4, 4); }); g.globalAlpha = 1;
  g.save(); g.translate(Math.round(32 + f * 4.8), Math.round(y0 + toPixel(arc[f]) * k)); g.scale(3, 3); drawHero(g, f === arc.length - 1 ? 'idle' : v < 0 ? 'jump' : 'fall', 0, 0, 0); g.restore();
  g.fillStyle = '#211e58'; g.fillRect(w - 80, 20, 60, y0 - 40); const mid = 20 + (y0 - 40) / 2, hh = v / 1248 * (y0 - 40) / 2; g.fillStyle = v < 0 ? P : C1; g.fillRect(w - 78, Math.min(mid, mid + hh), 56, Math.abs(hh)); text(g, v, w - 50, mid + 6, '#fff', 18, 'center'); 
}
function drawWave() {
  const [g, w, h] = ctx('how-wave'), m = h / 2; let lost = true; g.fillStyle = '#272468'; for (let y = 10; y < h; y += 20) g.fillRect(0, y, w, 1);
  for (let x = 0; x < w; x += 3) { const p = (x + t * .7) % 420 / 420, v = Math.round(Math.sin(p * p * 46) * amp * (p < .9 ? .25 + p * .8 : (1 - p) * 9.7)), q = quantize(v, wb); if (q) lost = false; g.fillStyle = '#51579e'; g.fillRect(x, m - v * .9 * 1.3, 2, 2); g.fillStyle = q ? C1 : P; g.fillRect(x, m - q * .9 * 1.3 - 1, 3, 4); }
  text(g, lost ? tr('波が消えた', 'The wave is gone') : tr(`小数部 ${wb}ビットで見える波`, `The wave in ${wb} fraction bits`), 14, 26, lost ? P : C1, 18);
}
function static_() { $('split-out').textContent = split; $('bits-out').textContent = wb; $('amp-out').textContent = `${amp}/256`; drawSplit(); drawShift(); }
function loop(now) { requestAnimationFrame(loop); if (!on) return; if (!last) last = now; acc += Math.min(80, now - last); last = now; while (acc >= 1000 / 60 - .01) { acc -= 1000 / 60; t++; } drawAdd(); drawGravity(); drawWave(); }
export function visible(v) { on = v; last = 0; if (v) static_(); }
export function init() {
  $('split').oninput = e => { split = +e.target.value; static_(); }; $('wbits').oninput = e => { wb = +e.target.value; static_(); }; $('amp').oninput = e => { amp = +e.target.value; static_(); };
  const cell = e => { const c = $('how-split'), b = c.getBoundingClientRect(), x = ((e.clientX - b.left) / b.width * c.width - 60) / 15 | 0, y = ((e.clientY - b.top) / b.height * c.height - 14) / 15 | 0; if (x >= 0 && x < 16 && y >= 0 && y < 16) { split = y * 16 + x + 1; $('split').value = split; static_(); } };
  $('how-split').onpointerdown = cell; $('how-split').onpointermove = e => e.buttons && cell(e);
  $('how-shift').onpointerdown = e => { const b = e.target.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * 360, i = x < 183 ? (x - 12) / 21 | 0 : (x - 18) / 21 | 0; if (i >= 0 && i < 16) { word ^= 1 << (15 - i); static_(); } };
  $('add-one').onclick = () => { word = (word + RUN) & 65535; static_(); }; $('word-zero').onclick = () => { word = 0; static_(); };
  onLang(static_); document.fonts?.ready.then(static_); requestAnimationFrame(loop);
}
