import { create, step, expand, pack, mover, toPixel, dropFraction, GRAVITY, T, PW, PH, ROWS, L, R, J, C, SPRING_TILE } from './core.mjs';
import { LEVELS } from './levels.mjs';
import { DEMO } from './demo.mjs';
import * as A from './art.mjs';
import * as snd from './audio.mjs';
import { $, tr, onLang } from './dom.mjs';

const cv = $('game'), cx = cv.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let VW = 320, VH = 190, scale = 4, buf, g, light, lg, half, hg, pad = 0, sky;
let mode = 'title', stage = 0, level, scene, tiles, state, inputs = [], record = [], ghost, ghostInputs, camX = 0, camY = 0, frame = 0, shown = true, paused = false;
let scarf = A.makeScarf(), parts = [], trail = [], heat = new Float32Array(256), shake = 0, freeze = 0, squash = 0, springs = {}, ripple = 0, clearWait = 0, sayText = '', acc = 0, last = 0, stageDirty = -1;
const keys = new Set(), touch = new Set(), scenes = {};
const store = { get(i) { try { const v = JSON.parse(localStorage.getItem('one256.v1.' + i)); return v && Array.isArray(v.runs) ? v : null; } catch { return null; } }, set(i, v) { try { localStorage.setItem('one256.v1.' + i, JSON.stringify(v)); } catch { /* 保存できない環境では記録しない */ } } };
export const time = n => `${(n / 3600) | 0}:${((n / 60) % 60).toFixed(2).padStart(5, '0')}`;

function resize() {
  const b = cv.getBoundingClientRect(); if (!b.width) return;
  const d = Math.min(3, devicePixelRatio || 1), W = Math.round(b.width * d), H = Math.round(b.height * d);
  scale = Math.max(1, Math.round(Math.min(H / 190, W / 235))); cv.width = W; cv.height = H; VW = Math.ceil(W / scale); VH = Math.ceil(H / scale);
  [buf, g] = A.canvas(VW, VH); [light, lg] = A.canvas(VW, VH); [half, hg] = A.canvas(Math.ceil(VW / 4), Math.ceil(VH / 4)); hg.imageSmoothingEnabled = true;
  pad = matchMedia('(pointer: coarse)').matches ? Math.round((b.height > b.width ? 150 : 20) * d / scale) : 0; sky = null;
}
function load(i) {
  stage = i; level = LEVELS[i]; scene = scenes[i] ??= A.makeScene(i); tiles = scene.tiles ??= A.makeTiles(level, scene.theme, i); sky = null;
  state = create(level); record = []; parts = []; trail = []; springs = {}; heat.fill(0); ripple = 0; clearWait = 0; camX = 0; camY = 240 - VH; stageDirty = -1;
  ghost = null; const best = store.get(i); if (mode === 'play' && best) { ghostInputs = expand(best.runs); ghost = create(level); }
  inputs = mode === 'play' ? null : expand(DEMO[i]);
}
export function start(i = 0, m = 'play') {
  mode = m; paused = false; load(i); snd.wake(); snd.music(i);
  for (const id of ['title', 'over', 'paused']) $(id).hidden = true; $('hud').hidden = false; $('auto').hidden = m !== 'watch'; $('touch').hidden = m !== 'play'; keys.clear(); touch.clear();
  document.activeElement?.blur();
}
export function title() { mode = 'title'; paused = false; load(0); snd.music(-1); snd.cutSound(false); $('title').hidden = false; $('over').hidden = $('paused').hidden = $('hud').hidden = $('touch').hidden = true; bests(); }
function bests() { for (let i = 0; i < 3; i++) { const b = store.get(i); $('best' + i).textContent = b ? time(b.t) : '—'; } }
export function pause(v = !paused) { if (mode === 'title' || !$('over').hidden) return; paused = v; $('paused').hidden = !v; if (v) { snd.music(-1); snd.cutSound(false); $('resume').focus(); } else { snd.music(stage); document.activeElement?.blur(); } }
export function visible(v) { shown = v; if (!v && mode !== 'title' && !paused) pause(true); if (v) { resize(); last = 0; } }

const MAP = { ArrowLeft: L, KeyA: L, ArrowRight: R, KeyD: R, Space: J, ArrowUp: J, KeyW: J, KeyZ: J, ShiftLeft: C, ShiftRight: C, KeyX: C };
addEventListener('keydown', e => {
  if (!shown) return; if (e.code === 'Escape' || e.code === 'KeyP') return pause();
  if (mode === 'title' || paused || !$('over').hidden) return;
  if (MAP[e.code]) { e.preventDefault(); keys.add(e.code); } if (e.code === 'KeyR' && mode === 'play' && !e.metaKey && !e.ctrlKey) start(stage);
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => { keys.clear(); touch.clear(); if (mode === 'play' && shown && !paused) pause(true); });
for (const b of document.querySelectorAll('[data-touch]')) {
  const v = +b.dataset.touch, off = () => { touch.delete(v); b.classList.remove('on'); };
  b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); touch.add(v); b.classList.add('on'); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, off); b.addEventListener('contextmenu', e => e.preventDefault());
}
const read = () => { let v = 0; for (const k of keys) v |= MAP[k]; for (const k of touch) v |= k; return v; };

function burst(x, y, n, colors, v = 1.6, up = 0) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = v * (.3 + Math.random()); parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - up, life: 14 + Math.random() * 22, c: colors[i % colors.length], s: Math.random() < .3 ? 2 : 1 }); } }
function handle(ev) {
  const x = toPixel(state.x) + PW / 2, y = toPixel(state.y) + PH, th = scene.theme, loud = mode !== 'title', [k, n] = ev.split(':');
  if (loud) snd.sfx(k, n ? state.count : 0);
  if (k === 'jump') { squash = 8; burst(x, y, 6, ['#ffffff', th.line], .8, .3); } else if (k === 'land') { squash = -7; burst(x, y, 5, ['#ffffff', th.line], .8, .3); }
  else if (k === 'cut') burst(x, y - 9, 12, ['#57f0ff', '#ffffff'], 1.8); else if (k === 'stomp') { const [dx, dy] = mover(level.drones[n], state.t); burst(toPixel(dx) + 8, toPixel(dy) + 8, 22, ['#f0467b', '#ffffff', '#ffd43b'], 2.2); freeze = 5; shake = 5; squash = 8; }
  else if (k === 'bit') { const b = level.bits[n]; burst(b[0] * T + 8, b[1] * T + 8, 8, ['#ffffff', '#57f0ff', '#ffe94a'], 1.3); } else if (k === 'spring') { squash = 12; springs[Math.round((toPixel(state.x) + 5 - 8) / T)] = 10; }
  else if (k === 'die') { burst(x, y - 8, 34, ['#ffd43b', '#ff4f79', '#ffffff'], 2.8); shake = 9; } else if (k === 'check') burst(x, y - 10, 12, [th.top, '#ffffff'], 1.4, .8);
  else if (k === 'goal') { burst(x, y - 10, 70, ['#ffd43b', '#ffffff', '#57f0ff', '#ff79d2'], 3.4); shake = 4; ripple = 1; if (loud) { snd.music(-1); snd.cutSound(false); if (stage === 2) snd.sfx('chirp'); } }
}
function tick() {
  frame++;
  if (freeze > 0) { freeze--; return; }
  const was = state.cut;
  if (!state.done) {
    const i = mode === 'play' ? read() : inputs[state.t] ?? 0;
    if (mode === 'play') record.push(i);
    step(state, i, level); state.events.slice().forEach(handle);
    if (ghost && !ghost.done) step(ghost, ghostInputs[ghost.t] ?? 0, level);
    if (was !== state.cut && mode !== 'title') snd.cutSound(state.cut);
  } else if (++clearWait === (stage === 2 ? 130 : 75)) finish();
  A.fillMoon(heat, state.x & 255);
  const x = toPixel(state.x) + PW / 2, y = toPixel(state.y) + PH;
  A.moveScarf(scarf, x - state.face * 3, y - 11, state.face, frame, state.face * (state.vx ? .8 : .35));
  if (state.cut && frame % 5 === 0) trail.push({ x, y, life: 26, face: state.face });
  if (state.ground && state.vx && frame % 9 === 0) parts.push({ x: x - state.face * 5, y, vx: -state.face * .3, vy: -.35, life: 12, c: '#ffffff', s: 1 });
  for (const p of parts) { p.x += p.vx; p.y += p.vy; p.vx *= .95; p.vy = p.vy * .95 + .04; p.life--; } parts = parts.filter(p => p.life > 0);
  for (const p of trail) p.life--; trail = trail.filter(p => p.life > 0);
  for (const k in springs) springs[k]--; squash += squash > 0 ? -1 : squash < 0 ? 1 : 0; if (shake) shake--; if (ripple) ripple++;
  // カメラ
  const bottom = 240 - VH + pad, tx = Math.max(0, Math.min(level.w * T - VW, x - VW * (mode === 'title' && VW > 260 ? .56 : .38) + (state.face < 0 ? -20 : 0))), ty = VH - pad > 250 ? bottom : Math.max(-30, Math.min(bottom, y - VH * .6));
  camX += (tx - camX) * (state.dead ? .04 : .14); camY += (ty - camY) * .1; if (Math.abs(tx - camX) < .5) camX = tx; if (frame < 2 || state.t < 3) { camX = tx; camY = ty; }
}
function finish() {
  if (mode === 'title') return load((stage + 1) % 3);
  if (mode === 'watch') return stage < 2 ? start(stage + 1, 'watch') : title();
  const old = store.get(stage), best = !old || state.t < old.t; if (best) store.set(stage, { t: state.t, runs: pack(record) });
  $('over').hidden = false; $('touch').hidden = true; $('over-title').textContent = stage === 2 ? tr('全ステージ クリア！', 'All stages clear!') : tr(`ステージ${stage + 1} クリア`, `Stage ${stage + 1} clear`);
  $('final').textContent = time(state.t); $('over-bits').textContent = `${state.count} / ${level.bits.length}`; $('over-miss').textContent = state.misses;
  $('over-best').textContent = best ? tr('最高記録！ 次からは、この走りがゴーストになる。', 'New best! This run is now your ghost.') : tr(`最高記録 ${time(old.t)}`, `Best ${time(old.t)}`);
  $('next').textContent = stage === 2 ? tr('ラボで確かめる', 'Try the lab') : tr('次のステージ', 'Next stage'); $('next').focus();
}
export function next() { if (stage === 2) { title(); location.hash = '#/lab'; } else start(stage + 1); }
export const again = () => start(stage);

function draw() {
  if (!buf) resize(); if (!buf) return;
  const th = scene.theme, sh = !calm && shake ? Math.round((Math.random() - .5) * shake * .7) : 0, ox = Math.round(camX) + sh, oy = Math.round(camY), t = frame;
  if (!sky) sky = A.ditherSky(8, VH, th.sky);
  lg.clearRect(0, 0, VW, VH); for (let x = 0; x < VW; x += 8) g.drawImage(sky, x, 0);
  for (const [x, y, r] of scene.stars) { const X = ((x - ox * .03) % 700 + 700) % 700, w = Math.sin(t * .03 + r * 60); if (X < VW && y < VH * .7) { g.globalAlpha = (r * .6 + .25 + w * .15) * (1 - y / (VH * .75)); g.fillStyle = '#fff'; g.fillRect(X | 0, y, r > .93 ? 2 : 1, r > .93 ? 2 : 1); g.globalAlpha = 1; } }
  if (stage === 2) waves(t);
  const mk = VW < 260 ? 3 : 4; A.drawPixelMoon(g, lg, Math.round(VW * (mode === 'title' || VW < 260 ? .8 : .62) - 8 * mk - ox * .008), mode === 'title' ? Math.round(VH * .12) : Math.round(VW < 260 ? 72 : VH * .07 - Math.min(oy, 0) * .1), heat, th, mk);
  const base = Math.min(VH, 240 - oy) - 200;
  scene.layers.forEach(([im, li], d) => { const p = [.08, .2, .42][d], X = -(((ox * p) % 640) | 0); for (let x = X; x < VW; x += 640) { const y = base + [4, 16, 30][d] - (oy * .1 * d | 0); g.drawImage(im, x, y); lg.globalCompositeOperation = 'destination-out'; lg.drawImage(im, x, y); lg.globalCompositeOperation = 'source-over'; lg.globalAlpha = .25 + d * .25; lg.drawImage(li, x, y); lg.globalAlpha = 1; } g.fillStyle = [th.far, th.mid, th.near][d]; g.fillRect(0, base + 200 + [4, 16, 30][d], VW, VH); });
  if (stage === 1) for (let i = 0; i < 16; i++) { const X = ((i * 97 + t * (1 + i % 3) * .8 - ox * .5) % (VW + 40) + VW + 40) % (VW + 40) - 20 | 0, y = (i * 53) % VH; for (const q of [g, lg]) { q.fillStyle = th.win[i % 3]; q.fillRect(X, y, 7, 1); } }

  g.drawImage(tiles[0], -ox, -oy); lg.globalCompositeOperation = 'destination-out'; lg.drawImage(tiles[0], -ox, -oy); lg.globalCompositeOperation = 'source-over'; lg.drawImage(tiles[1], -ox, -oy);
  level.checkpoints.forEach(([x, y], i) => { if (!i) return; const X = x * T - ox + 3, Y = y * T - oy, on = state.cp >= i; g.fillStyle = '#17133b'; g.fillRect(X, Y - 22, 4, 22); g.fillStyle = th.line; g.fillRect(X + 1, Y - 21, 2, 21); for (const q of on ? [g, lg] : [g]) { q.fillStyle = on ? th.top : '#555a8c'; q.fillRect(X - 2, Y - 29, 8, 8); } g.fillStyle = on ? '#fff' : '#7a80b5'; g.fillRect(X - 1, Y - 28, 3, 3); });
  goal(level.goal[0] * T - ox, level.goal[1] * T - oy, t);
  for (let x = Math.max(0, ox >> 4); x <= (ox + VW) >> 4 && x < level.w; x++) for (let y = 0; y < ROWS; y++) if (level.grid[y * level.w + x] === SPRING_TILE) A.drawSpring(g, x * T - ox, y * T - oy, springs[x] ?? 0);
  for (const m of level.movers) { const [x, y] = mover(m, state.t); A.drawMover(g, lg, toPixel(x) - ox, toPixel(y) - oy, m.w * T, th); }
  level.bits.forEach(([x, y], i) => { const X = x * T - ox; if (!state.got[i] && X > -16 && X < VW) A.drawBit(g, lg, X, y * T - oy, t, stage); });
  level.drones.forEach((d, i) => { if (state.killed[i]) return; const [x, y] = mover(d, state.t), X = toPixel(x) - ox; if (X > -16 && X < VW) A.drawDrone(g, lg, X, toPixel(y) - oy, t); });

  if (state.cut) { g.fillStyle = '#57f0ff'; g.globalAlpha = .28; for (let x = -(ox & 15); x < VW; x += 16) for (let y = -(oy & 15); y < VH; y += 16) g.fillRect(x, y, 2, 2); g.globalAlpha = 1; }
  for (const p of trail) { g.globalAlpha = p.life / 34; A.drawHero(g, 'cut', 0, p.x - ox, p.y - oy, p.face, '#57f0ff'); g.globalAlpha = 1; }
  if (ghost && !ghost.dead && !ghost.done) { g.globalAlpha = .4; hero(ghost, ox, oy, '#c7d4ff'); g.globalAlpha = 1; }
  if (!state.dead) {
    const x = toPixel(state.x) + PW / 2 - ox, y = toPixel(state.y) + PH - oy;
    A.drawScarf(g, scarf, ox, oy, state.cut ? '#57f0ff' : '#ff4f79', state.cut ? '#1d8fc4' : '#b92b65'); hero(state, ox, oy, null, true);
    if (state.cut) { lg.fillStyle = '#57f0ff70'; lg.fillRect(x - 9, y - 22, 18, 22); }
    if (!state.ground && mode !== 'title') { // 頭上に「いまの縦の速さの整数部」
      const n = dropFraction(state.vy) / -256, zero = n === 0; g.fillStyle = zero ? '#ffe94a' : '#17133b'; const s = String(n), w = s.length * 8 + 2; g.fillRect(x - w / 2 | 0, y - 42, w, 14); A.drawText(g, s, (x - w / 2 | 0) + 2, y - 40, zero ? '#17133b' : '#ffffff', 2);
    }
  }
  for (const p of parts) for (const q of [g, lg]) { q.fillStyle = p.c; q.fillRect(p.x - ox | 0, p.y - oy | 0, p.s, p.s); }
  if (ripple) for (let i = 0; i < 4; i++) ring(level.goal[0] * T - ox + 12, level.goal[1] * T - oy - 24, (ripple - i * 9) * 4, 1 - ripple / 130, ['#ffffff', '#57f0ff', '#ffe94a', '#ff79d2'][i]);

  hg.clearRect(0, 0, half.width, half.height); hg.drawImage(light, 0, 0, half.width, half.height);
  cx.imageSmoothingEnabled = false; cx.globalCompositeOperation = 'source-over'; cx.drawImage(buf, 0, 0, VW * scale, VH * scale);
  cx.imageSmoothingEnabled = true; cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = .62; cx.drawImage(half, 0, 0, VW * scale, VH * scale); cx.globalAlpha = .3; cx.drawImage(half, -6 * scale, -6 * scale, (VW + 12) * scale, (VH + 12) * scale); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
}
function hero(s, ox, oy, tint, main) {
  const x = toPixel(s.x) + PW / 2 - ox, y = toPixel(s.y) + PH - oy, pose = s.cut ? 'cut' : !s.ground ? s.vy < 0 ? 'jump' : 'fall' : s.vx ? 'run' : 'idle', q = main ? squash / 40 : 0;
  A.drawHero(g, pose, pose === 'run' ? (s.t >> 2) & 7 : pose === 'idle' ? ((s.t >> 5) & 1) + (s.t % 190 < 8 ? 2 : 0) : 0, x, y, s.face, tint, 1 - q * .7, 1 + q);
}
function ring(x, y, r, a, c) { if (r <= 0 || a <= 0) return; g.globalAlpha = lg.globalAlpha = a; const n = Math.min(260, r * 4 | 0); for (const q of [g, lg]) { q.fillStyle = c; for (let i = 0; i < n; i++) { const k = i / n * Math.PI * 2; q.fillRect(x + Math.cos(k) * r | 0, y + Math.sin(k) * r | 0, 1, 1); } } g.globalAlpha = lg.globalAlpha = 1; }
function waves(t) { // ゴールに近づくほど速く回る連星（演出）
  const near = Math.min(1, state.x / 256 / (level.w * T)), X = VW * .34 | 0, Y = VH * .24 | 0, a = t * (.025 + near * .09), r = 15 - near * 9;
  for (let i = 0; i < 6; i++) { const R0 = (t * .5 + i * 24) % 144; ring(X, Y, R0 + 8, .34 * (1 - R0 / 144), '#8fd8ff'); }
  for (const [k, c] of [[0, '#ffffff'], [Math.PI, '#ffe27a']]) for (const q of [g, lg]) { q.fillStyle = c; q.fillRect(X + Math.cos(a + k) * r - 2 | 0, Y + Math.sin(a + k) * r * .5 - 2 | 0, 5, 5); }
}
function goal(x, y, t) {
  const c = ['#57f0ff', '#ff79d2', '#ffe94a', '#7dffb0']; g.fillStyle = '#17133b'; g.fillRect(x - 2, y - 46, 32, 46); for (const q of [g, lg]) { q.fillStyle = '#ffffff'; q.fillRect(x, y - 44, 28, 2); q.fillRect(x, y - 44, 2, 44); q.fillRect(x + 26, y - 44, 2, 44); }
  for (let i = 0; i < 60; i++) { const k = (t * .5 + i * 7) % 40, w = 2 + (i % 3); for (const q of [g, lg]) { q.globalAlpha = (1 - k / 40) * .8; q.fillStyle = c[i & 3]; q.fillRect(x + 3 + (i * 11) % 20, y - 3 - k | 0, w, w); q.globalAlpha = 1; } }
}
const setText = (id, v) => { const e = $(id); if (e.textContent !== v) e.textContent = v; };
function hud() {
  const frac = state.x & 255, cut = state.cut; setText('time', time(state.t)); setText('count', `${state.count}/${level.bits.length}`); setText('miss', String(state.misses));
  setText('r-pos', String(toPixel(state.x))); setText('r-frac', String(frac)); $('r-mark').style.transform = `translateX(${frac / 255 * 100}%)`;
  setText('r-speed', String(Math.abs(state.vx))); setText('r-speed2', cut ? '1.000' : (Math.abs(state.vx) / 256).toFixed(3)); setText('r-g', cut ? '0' : String(GRAVITY)); $('reg').classList.toggle('cut', cut);
  for (let i = 0; i < 8; i++) $('energy').children[i].style.setProperty('--v', Math.max(0, Math.min(1, state.energy / 32 - i))); $('energy').classList.toggle('low', state.energy < 70);
  const p = state.x / 4096, h = level.hints.findLast(h => p >= h[0] && p <= h[1]); const s = h && !state.done ? tr(h[2], h[3]) : ''; if (s !== sayText) { sayText = s; $('say').textContent = s; $('say').hidden = !s; }
  if (stageDirty !== stage) { stageDirty = stage; setText('stage-name', `${stage + 1}  ${tr(level.name, level.en)}`); }
}
onLang(() => { stageDirty = -1; sayText = null; });
function loop(now) {
  requestAnimationFrame(loop); if (!shown) return;
  if (!last) last = now; acc += Math.min(100, now - last); last = now; let n = 0;
  while (acc >= 1000 / 60 - .01 && n++ < 6) { acc -= 1000 / 60; if (!paused && $('over').hidden) tick(); }
  draw(); if (mode !== 'title') hud();
}
export function init() { new ResizeObserver(resize).observe(cv); title(); requestAnimationFrame(loop); }
