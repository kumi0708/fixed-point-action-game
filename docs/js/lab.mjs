import { quantize, jumpArc, toPixel, RUN, GRAVITY, JUMP } from './core.mjs';
import { drawHero, drawText, drawPixelMoon, fillMoon, makeScene, ditherSky, THEMES } from './art.mjs';
import { $, tr, onLang, pixelView } from './dom.mjs';
let on = false, tab = 'race', bits = 0, speed = RUN, jb = 2, grav = GRAVITY, jump = -JUMP, order = 'v', run = true, slow = false, f = 0, a = 0, b = 0, rest = 0, clock = 0, rows = [], scene, sky = {}, heat = [new Float32Array(256), new Float32Array(256)], acc = 0, last = 0, jt = 0, track = 280;
const BITS = [0, 1, 2, 3, 4, 8], KEEP = '#57f0ff', DROP = '#ff79a8';
const pxv = n => (n / 256).toFixed(3);
function reset() { f = a = b = rest = 0; rows = [[0, 0, 0]]; heat.forEach(h => h.fill(0)); table(); }
function advance() {
  if (rest) { if (--rest === 0) reset(); return; }
  f++; a += speed; b += quantize(speed, bits); rows.push([f, a, b]); if (rows.length > 6) rows.shift();
  if (toPixel(a) >= track) rest = 110; table();
}
function table() {
  $('race-rows').innerHTML = rows.map(([n, x, y]) => `<tr><td>${n}</td><td>${x}</td><td>${pxv(x)}</td><td class="keep">${toPixel(x)}</td><td class="drop">${toPixel(y)}</td></tr>`).join('');
  $('gap').textContent = toPixel(a) - toPixel(b);
}
function labels() {
  const q = quantize(speed, bits); $('speed-out').textContent = `${pxv(speed)} × 256 = ${speed}`; $('drop-speed').textContent = `${q} / 256 = ${pxv(q)}`;
  for (const e of document.querySelectorAll('[data-bits]')) e.setAttribute('aria-pressed', String(+e.dataset.bits === bits)); for (const e of document.querySelectorAll('[data-jb]')) e.setAttribute('aria-pressed', String(+e.dataset.jb === jb));
  for (const e of document.querySelectorAll('[data-order]')) e.setAttribute('aria-pressed', String(e.dataset.order === order)); for (const e of document.querySelectorAll('[data-g]')) e.setAttribute('aria-pressed', String(+e.dataset.g === grav));
  $('run').textContent = run ? tr('止める', 'Pause') : tr('走らせる', 'Run'); $('slow').setAttribute('aria-pressed', String(slow));
  $('race-note').textContent = q === speed ? tr('差は出ない。この速さなら、このビット数で割り切れる。', 'No gap: this speed fits exactly in that many bits.') : tr(`毎フレーム ${speed - q}/256 ピクセルずつ置いていかれる。`, `It loses ${speed - q}/256 of a pixel every frame.`);
  const g = quantize(grav, jb), A = jumpArc({ jump, gravity: grav, order }), B = jumpArc({ jump, gravity: grav, bits: jb, order }), top = o => Math.round(-Math.min(...o) / 256);
  $('g-out').textContent = `${pxv(grav)} × 256 = ${grav}`; $('j-out').textContent = `${pxv(jump)} × 256 = ${jump}`; $('g-int').textContent = g; $('apex').textContent = g ? top(B) + 'px' : '∞'; $('air').textContent = g ? B.length - 1 : '∞';
  const gone = g === 0; $('jump-note').textContent = gone ? tr(`重力 ${grav}/256 が、${jb}ビットでは 0 に。もう落ちてこない。`, `Gravity ${grav}/256 becomes 0 with ${jb} bits. No coming down.`) : top(A) === top(B) && A.length === B.length ? tr('2人の軌道はぴったり同じ。', 'Both arcs are identical.') : tr(`高さの差は ${Math.abs(top(A) - top(B))} ピクセル。`, `Heights differ by ${Math.abs(top(A) - top(B))} pixels.`);
}
function backdrop(g, w, h, st, shift) { const k = st + ':' + h; g.fillStyle = '#000'; const s = sky[k] ??= ditherSky(8, h, THEMES[st].sky); for (let x = 0; x < w; x += 8) g.drawImage(s, x, 0); scene ??= [makeScene(0), , makeScene(2)]; for (const d of [0, 1]) for (let x = -(shift * (d + 1) * .1 % 640 | 0); x < w; x += 640) g.drawImage(scene[st].layers[d][0], x, h - 186 + d * 18); }
function floor(g, w, y, h, c) { g.fillStyle = '#1b1645'; g.fillRect(0, y, w, h); g.fillStyle = c; g.fillRect(0, y, w, 2); g.fillStyle = '#383080'; for (let x = 0; x < w; x += 16) g.fillRect(x, y + 2, 1, 6); }
function drawRace() {
  const [g, w, h] = pixelView($('lab-canvas'), 360), x0 = 24; track = w - 54; const mid = h * .46 + 10 | 0; backdrop(g, w, mid, 0, f); g.save(); g.translate(0, mid); backdrop(g, w, h - mid, 0, f); g.restore(); g.save(); g.beginPath(); g.rect(0, 0, w, mid); g.clip(); backdrop(g, w, mid, 0, f); g.restore();
  const small = w < 260 || h < 170, size = small ? 2 : 3, ys = [h * .46 | 0, h * .93 | 0], vals = [a, b], cols = [KEEP, DROP]; const null2 = { fillRect() { }, globalAlpha: 1 };
  ys.forEach((y, i) => {
    const v = vals[i], X = x0 + toPixel(v); floor(g, w, y, i ? h - y : 11, cols[i]); g.fillStyle = '#fff'; for (let k = 0; k < 14; k++) { g.fillStyle = (k + (k >> 1)) & 1 ? '#17133b' : '#fff'; g.fillRect(x0 + track + (k & 1) * 3 + 8, y - 21 + (k >> 1) * 3, 3, 3); }
    g.globalAlpha = .25; for (let k = 1; k < 5; k++) { const q = v - (i ? quantize(speed, bits) : speed) * k * 7; if (q > 0) drawHero(g, 'run', (f >> 2) - k & 7, x0 + toPixel(q), y, 1, cols[i]); } g.globalAlpha = 1;
    drawHero(g, speed ? 'run' : 'idle', rest && !i ? 0 : (f >> 2) & 7, X, y); const n = 16 * size, mx = w - n - 10, my = y - n - (small ? 30 : 26);
    drawPixelMoon(g, null2, mx, my, heat[i], { moon: cols[i] }, size); const t = `${toPixel(v)}`; g.fillStyle = '#17133b'; g.fillRect(X - 13, y - 42, t.length * 8 + 3, 14); drawText(g, t, X - 11, y - 40, '#fff', 2);
  });
  if (a > b) { const xa = x0 + toPixel(a), xb = x0 + toPixel(b), y = ys[1] - 10; g.fillStyle = '#ffe94a'; for (let x = xb + 10; x < xa; x += 4) g.fillRect(x, y, 2, 2); g.fillRect(xa, y - 8, 1, 18); }
}
function drawJump() {
  const [g, w, h] = pixelView($('lab-canvas'), 250), y0 = h - 22, x0 = 34; backdrop(g, w, h, 2, jt * .5); floor(g, w, y0, 22, '#f4fbff');
  const arcs = [[jumpArc({ jump, gravity: grav, order }), KEEP], [jumpArc({ jump, gravity: grav, bits: jb, order }), '#ffe94a']], len = Math.min(230, Math.max(arcs[0][0].length, quantize(grav, jb) ? arcs[1][0].length : 110) + 34), t = jt % len;
  arcs.forEach(([o, c], i) => { for (let k = 0; k < o.length; k += 1) { const x = x0 + toPixel(k * RUN), y = y0 - 9 + toPixel(o[k]); if (y < 0 || x > w) break; g.globalAlpha = k <= t ? 1 : .28; g.fillStyle = c; if (k % 2 === i) g.fillRect(x - 1, y, 2, 2); } g.globalAlpha = 1; });
  arcs.forEach(([o, c], i) => { const k = Math.min(t, o.length - 1), y = y0 + toPixel(o[k]), x = x0 + toPixel(k * RUN); if (i === 0) g.globalAlpha = .65; if (y > -10) drawHero(g, k === o.length - 1 ? 'idle' : k && o[k] < o[k - 1] ? 'jump' : 'fall', 0, x, y, 1, i ? null : c); else { g.fillStyle = c; for (let j = 0; j < 5; j++) g.fillRect(x - j, 3 + j, j * 2 + 1, 1); } g.globalAlpha = 1; });
}
function loop(now) {
  requestAnimationFrame(loop); if (!on) return; if (!last) last = now; acc += Math.min(80, now - last); last = now;
  while (acc >= 1000 / 60 - .01) { acc -= 1000 / 60; clock++; if (slow && clock % 12) continue; if (tab === 'race') { if (run) advance(); fillMoon(heat[0], a & 255); fillMoon(heat[1], b & 255); } else jt++; }
  tab === 'race' ? drawRace() : drawJump();
}
export function visible(v, t) { on = v; last = 0; tab = t; $('lab-race').hidden = t !== 'race'; $('lab-jump').hidden = t !== 'jump'; $('race-tags').hidden = t !== 'race'; $('jump-tags').hidden = t !== 'jump'; for (const e of document.querySelectorAll('[data-tab]')) e.toggleAttribute('aria-current', e.dataset.tab === t); }
export function init() {
  const chips = (id, key, get) => { $(id).innerHTML = BITS.map(n => `<button data-${key}="${n}">${n}</button>`).join(''); for (const e of $(id).children) e.onclick = () => { get(+e.dataset[key]); labels(); }; };
  chips('bits', 'bits', n => { bits = n; reset(); }); chips('jbits', 'jb', n => { jb = n; jt = 0; });
  $('speed').oninput = e => { speed = +e.target.value; reset(); labels(); }; $('mm').onclick = () => { speed = RUN; $('speed').value = RUN; reset(); labels(); };
  $('run').onclick = () => { run = !run; labels(); }; $('one').onclick = () => { run = false; if (rest) reset(); advance(); labels(); }; $('slow').onclick = () => { slow = !slow; labels(); };
  $('grav').oninput = e => { grav = +e.target.value; jt = 0; labels(); }; $('jspeed').oninput = e => { jump = +e.target.value; jt = 0; labels(); };
  for (const e of document.querySelectorAll('[data-g]')) e.onclick = () => { grav = +e.dataset.g; $('grav').value = grav; jt = 0; labels(); };
  for (const e of document.querySelectorAll('[data-order]')) e.onclick = () => { order = e.dataset.order; jt = 0; labels(); };
  onLang(labels); reset(); labels(); requestAnimationFrame(loop);
}
