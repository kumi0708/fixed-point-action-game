// 画像素材は使わず、すべてコードで描く。
import { T, ROWS, SOLID, ONEWAY, SPIKE, SPRING_TILE, tileAt, SIN } from './core.mjs';

export function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return [c, g]; }
export function rng(seed) { return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

export const THEMES = [
  { sky: ['#0b1035', '#1b1a5c', '#43277f', '#8a3291', '#e0567f', '#ff9a68'], far: '#3a2878', mid: '#251c5c', near: '#15123f', win: ['#ffd66b', '#ff8fb0', '#7be7ff'], fill: '#241d54', fill2: '#1b1645', line: '#383080', top: '#5ff2d4', top2: '#1f9aa5', moon: '#ffe9a8', spike: '#ff5577' },
  { sky: ['#03110f', '#05201c', '#07352c', '#0a5040', '#0f6b4d', '#1d8a58'], far: '#0a3b32', mid: '#082a27', near: '#051a1b', win: ['#ffcf4d', '#7dffb0', '#5ce1ff'], fill: '#10282e', fill2: '#0b1d24', line: '#1e4a4c', top: '#ffd257', top2: '#b36b1e', moon: '#9dffc4', spike: '#ff6a4d' },
  { sky: ['#02030f', '#070b2b', '#0f1a4e', '#1f3a7d', '#3f78ab', '#a5d8d0'], far: '#1c2f66', mid: '#142250', near: '#0b1233', win: ['#ff5b6e', '#ffffff', '#ffe27a'], fill: '#26366b', fill2: '#1c2957', line: '#3d5392', top: '#f4fbff', top2: '#8fb5dc', moon: '#cfe6ff', spike: '#ff4d68' },
];

export function ditherSky(w, h, colors) {
  const [c, g] = canvas(w, h), im = g.createImageData(w, h), cs = colors.map(hex);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = Math.min(.9999, y / h) * (cs.length - 1), i = v | 0, q = (v - i) * 16 > BAYER[(y & 3) * 4 + (x & 3)] + .5 ? i + 1 : i, k = (y * w + x) * 4;
    im.data.set(cs[q], k); im.data[k + 3] = 255;
  }
  g.putImageData(im, 0, 0); return c;
}

// 近景・中景・遠景。横に繰り返す。light は光だけを集めたもの。
function layer(theme, stage, depth) {
  const W = 640, H = 200, [c, g] = canvas(W, H), [l, lg] = canvas(W, H), r = rng(stage * 91 + depth * 17 + 5), color = [theme.far, theme.mid, theme.near][depth];
  const lamp = (x, y, w, h, col) => { for (const t of [g, lg]) { t.fillStyle = col; t.fillRect(x, y, w, h); } };
  g.fillStyle = color;
  if (stage === 0) {
    for (let x = 0; x < W;) {
      const w = Math.min(W - x, 22 + r() * 34 | 0), h = 36 + r() * (58 + depth * 14) + (2 - depth) * 26 | 0, y = H - h;
      g.fillStyle = color; g.fillRect(x, y, w, h);
      if (r() < .5) g.fillRect(x + 4, y - 5, 8, 5);
      if (r() < .45) { g.fillRect(x + w - 8, y - 16, 1, 16); if (depth) lamp(x + w - 8, y - 17, 1, 1, '#ff4d68'); g.fillStyle = color; }
      if (r() < .3) { g.fillRect(x + 6, y - 12, 12, 8); g.fillRect(x + 7, y - 4, 1, 4); g.fillRect(x + 16, y - 4, 1, 4); }
      const col = theme.win[r() * 3 | 0];
      for (let yy = y + 6; yy < H - 4; yy += 7) for (let xx = x + 4; xx < x + w - 4; xx += 6) if (r() < .34) { g.globalAlpha = .35 + depth * .3; g.fillStyle = r() < .8 ? theme.win[0] : col; g.fillRect(xx, yy, 2, 3); g.globalAlpha = 1; if (r() < .35 && depth) { lg.fillStyle = col; lg.fillRect(xx, yy, 2, 3); } }
      x += w + (r() < .3 ? 5 : 0);
    }
    if (depth === 2) for (const [x, y, s, col] of [[60, 104, '256', '#57f0ff'], [270, 112, '352', '#ff79d2'], [480, 98, '64', '#ffe94a']]) {
      const w = s.length * 8 + 7; g.fillStyle = '#0a0a28'; g.fillRect(x, y, w, 18); g.fillRect(x + 4, y + 18, 2, 90); g.fillRect(x + w - 6, y + 18, 2, 90);
      for (const t of [g, lg]) { t.strokeStyle = col; t.strokeRect(x + .5, y + .5, w - 1, 17); drawText(t, s, x + 4, y + 4, col, 2); }
    }
  } else if (stage === 1) {
    for (let i = 0; i < 17 - depth * 3; i++) {
      const w = 34 + r() * 56 | 0, h = 22 + r() * 44 | 0, x = r() * (W - w) | 0, y = 24 + r() * 140 | 0;
      g.fillStyle = color; g.fillRect(x, y, w, h); g.fillStyle = theme.line; if (depth) { g.fillRect(x, y, w, 1); g.fillRect(x + 5, y + 5, 2, 2); }
      g.fillStyle = color; for (let k = 4; k < w - 3; k += 6) { g.fillRect(x + k, y - 4, 2, 4); g.fillRect(x + k, y + h, 2, 4); }
    }
    for (let i = 0; i < 20; i++) { // 配線
      let x = r() * W | 0, y = r() * H | 0; const col = theme.win[r() * 3 | 0];
      for (let k = 0; k < 5; k++) { const n = 14 + r() * 46 | 0; g.globalAlpha = .18 + depth * .12; g.fillStyle = col; if (k & 1) { g.fillRect(x, y, 1, n); y += n; } else { g.fillRect(x, y, n, 1); x += n; } g.globalAlpha = 1; }
      lamp(x - 1, y - 1, 3, 3, col);
    }
    if (depth === 2) { g.fillStyle = color; for (let x = 0; x < W; x += 16) { const h = 18 + r() * 46 | 0; g.fillStyle = color; g.fillRect(x, H - h, 14, h); lamp(x + 3, H - h + 3, 2, 2, theme.win[r() * 3 | 0]); } }
  } else {
    for (let x = 0; x < W; x++) {
      const p = x / W * Math.PI * 2, h = 62 - depth * 14 + Math.sin(p * (2 + depth) + depth) * 18 + Math.sin(p * (5 + depth * 3)) * 9 + Math.sin(p * 19) * 2 | 0;
      g.fillStyle = color; g.fillRect(x, H - h, 1, h); if (depth < 2) { g.fillStyle = depth ? '#2b4384' : '#34559a'; g.fillRect(x, H - h, 1, 1); }
    }
    if (depth === 1) { // 干渉計の建物と長い腕
      g.fillStyle = '#8fa6cf'; g.fillRect(150, 138, 330, 5); g.fillStyle = '#dcebff'; g.fillRect(150, 137, 330, 2); g.fillStyle = '#6e86b4'; for (let x = 160; x < 480; x += 20) g.fillRect(x, 143, 3, 12);
      g.fillStyle = '#b4c8e8'; g.fillRect(122, 122, 42, 32); g.fillStyle = '#f2f8ff'; g.fillRect(120, 119, 46, 4); lamp(140, 131, 4, 4, '#ff5b6e'); lamp(150, 139, 330, 1, '#ff5b6e');
    }
    if (depth === 2) for (let i = 0; i < 46; i++) { const x = r() * W | 0, h = 4 + r() * 9 | 0; g.fillStyle = color; g.fillRect(x, H - 50 - h, 2, h + 30); }
  }
  return [c, l];
}
export function makeScene(stage) {
  const theme = THEMES[stage], r = rng(stage + 77), stars = Array.from({ length: 130 }, () => [r() * 700 | 0, r() * 330 | 0, r()]);
  return { theme, stage, sky: ditherSky(8, 260, theme.sky), layers: [0, 1, 2].map(d => layer(theme, stage, d)), stars };
}

// 3×5の数字と少しの記号
const FONT = { 0: 'uvvvu', 1: '26227', 2: '71747', 3: '71717', 4: '55711', 5: '74717', 6: '74757', 7: '71122', 8: '75757', 9: '75717', '-': '00700', '/': '11244', '+': '02720', '.': '00002', '=': '07070' };
FONT[0] = '75557';
export function drawText(g, s, x, y, color, k = 1) {
  g.fillStyle = color;
  for (const ch of String(s)) { const f = FONT[ch]; if (f) for (let j = 0; j < 5; j++) { const b = +f[j]; for (let i = 0; i < 3; i++) if (b & 4 >> i) g.fillRect(x + i * k, y + j * k, k, k); } x += 4 * k; }
}

// 主人公：端数を運ぶ配達人。フードとマフラーの小さな走者。
const HEAD = [
  '....oooooo....', '..ooYYYYYYoo..', '.oYHHYYYYYYYo.', '.oYHYYYYYYYYYo', 'oYHYYYooooooYo', 'oYYYYoFFFFFFo.', 'oYYYoFFeFFeFo.', 'oYYYoFFeFFeFo.', 'oyYYoFpFFFFpo.', '.oyYYoffffffo.', '..ooyyoooooo..',
];
const PAL = { o: '#17133b', Y: '#ffd43b', H: '#fff6b0', y: '#e8912d', F: '#ffe0c2', f: '#eeb08e', e: '#2a1d4f', p: '#ff9a9a' };
const px = (g, c, x, y, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
function limb(g, x0, y0, x1, y1, w, c) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) px(g, c, Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), w, w); }
function makeFrame(pose, k) {
  const [c, g] = canvas(26, 26), bob = pose === 'run' ? (k % 4 < 2 ? 0 : 1) : pose === 'idle' ? (k & 1) : 0, lean = pose === 'run' ? 1 : pose === 'cut' ? 2 : 0, hip = 20 - (pose === 'run' ? bob : 0), cx = 12;
  const foot = (a, front) => {
    let fx, fy;
    if (pose === 'run') { const t = (k / 8 + a) * Math.PI * 2; fx = cx - 1 + Math.cos(t) * 5; fy = 23 - Math.max(0, Math.sin(t)) * 4; }
    else if (pose === 'idle') { fx = cx - 3 + a * 8; fy = 23; }
    else if (pose === 'jump') { fx = cx - 4 + a * 12; fy = front ? 20 : 23; }
    else if (pose === 'fall') { fx = cx - 4 + a * 10; fy = front ? 23 : 21; }
    else { fx = cx - 9 + (front ? 2 : 0); fy = front ? 22 : 20; }
    fx = Math.round(fx); fy = Math.round(fy);
    limb(g, cx - 1 + (front ? 1 : -1), hip - 1, fx, fy - 1, 3, PAL.o); limb(g, cx - 1 + (front ? 1 : -1), hip - 1, fx, fy - 1, 2, front ? '#3d4fb8' : '#2b3788');
    px(g, PAL.o, fx - 1, fy - 1, 6, 4); px(g, front ? '#4deedd' : '#27a7ad', fx, fy, 4, 2);
  };
  const arm = (front) => {
    const t = k / 8 * Math.PI * 2 + (front ? Math.PI : 0); let ax = cx + (front ? 0 : 3), hx, hy;
    if (pose === 'run') { hx = ax + Math.cos(t) * 5; hy = 18 - Math.abs(Math.cos(t)) * 2; } else if (pose === 'cut') { hx = front ? cx + 11 : cx - 8; hy = front ? 15 : 16; } else if (pose === 'jump') { hx = ax + (front ? 5 : -6); hy = front ? 12 : 18; } else if (pose === 'fall') { hx = ax + (front ? 6 : -7); hy = 12; } else { hx = ax; hy = 19; }
    limb(g, ax - 1, 14, Math.round(hx) - 1, Math.round(hy) - 1, 4, PAL.o); limb(g, ax, 15, Math.round(hx), Math.round(hy), 2, front ? '#ffd43b' : '#d8842c'); px(g, '#ffe0c2', Math.round(hx), Math.round(hy), 2, 2);
  };
  foot(.5, false); arm(false); foot(0, true);
  px(g, PAL.o, cx - 5 + lean, 13 + bob, 10, 8); px(g, PAL.Y, cx - 4 + lean, 13 + bob, 8, 7); px(g, PAL.y, cx - 4 + lean, 18 + bob, 8, 2); px(g, PAL.H, cx + 1 + lean, 14 + bob, 1, 4);
  arm(true);
  HEAD.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') px(g, pose === 'idle' && k === 3 && ch === 'e' && j === 6 ? PAL.F : PAL[ch], i + cx - 7 + lean, j + 2 + bob); }));
  px(g, '#ff4f79', cx - 4 + lean, 13 + bob, 9, 2); px(g, '#b92b65', cx - 4 + lean, 14 + bob, 9, 1);
  return c;
}
let frames;
export function heroFrame(pose, k) {
  frames ??= { run: Array.from({ length: 8 }, (_, i) => makeFrame('run', i)), idle: [0, 1, 2, 3].map(i => makeFrame('idle', i)), jump: [makeFrame('jump', 0)], fall: [makeFrame('fall', 0)], cut: [makeFrame('cut', 0)] };
  const f = frames[pose]; return f[k % f.length];
}
// x,y は足元中央。戻り値なし。
export function drawHero(g, pose, k, x, y, face = 1, tint, sx = 1, sy = 1) {
  let f = heroFrame(pose, k);
  if (tint) f = silhouette(f, tint);
  g.save(); g.translate(x, y); g.scale(face * sx, sy); g.drawImage(f, -13, -25); g.restore();
}
const tints = new Map();
function silhouette(f, color) { let m = tints.get(f); if (!m) tints.set(f, m = {}); if (!m[color]) { const [c, g] = canvas(f.width, f.height); g.drawImage(f, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = color; g.fillRect(0, 0, 30, 30); m[color] = c; } return m[color]; }

// マフラーは本物の紐として動かす（見た目専用なので普通の小数を使う）
export function makeScarf() { return Array.from({ length: 9 }, () => ({ x: 0, y: 0 })); }
export function moveScarf(s, x, y, face, t, wind) {
  if (Math.abs(s[0].x - x) > 60) s.forEach((p, i) => { p.x = x - i * face * 2; p.y = y; });
  s[0].x = x; s[0].y = y;
  for (let i = 1; i < s.length; i++) { const p = s[i], q = s[i - 1]; p.x -= wind; p.y += .35 + Math.sin(t * .22 - i * .8) * .5; const dx = p.x - q.x, dy = p.y - q.y, d = Math.hypot(dx, dy) || 1; if (d > 2.3) { p.x = q.x + dx / d * 2.3; p.y = q.y + dy / d * 2.3; } }
}
export function drawScarf(g, s, ox, oy, c1 = '#ff4f79', c2 = '#b92b65') {
  for (let i = s.length - 1; i > 0; i--) { const a = s[i], b = s[i - 1]; limb(g, a.x - ox, a.y - oy + 1, b.x - ox, b.y - oy + 1, 2, c2); limb(g, a.x - ox, a.y - oy, b.x - ox, b.y - oy, i > 5 ? 1 : 2, c1); }
}

export function makeTiles(level, theme, stage) {
  const [c, g] = canvas(level.w * T, (ROWS + 12) * T), [l, lg] = canvas(level.w * T, (ROWS + 12) * T), r = rng(stage * 7 + 3), at = (x, y) => tileAt(level, x, Math.min(y, ROWS - 1));
  for (let y = 0; y < ROWS + 12; y++) for (let x = 0; x < level.w; x++) {
    const k = at(x, y), X = x * T, Y = y * T; if (y >= ROWS && k !== SOLID) continue;
    if (k === SOLID) {
      px(g, theme.fill, X, Y, T, T);
      if (stage === 0) { px(g, theme.fill2, X, Y + 7, T, 1); px(g, theme.fill2, X, Y + 15, T, 1); px(g, theme.fill2, X + (y & 1 ? 4 : 11), Y, 1, 7); px(g, theme.fill2, X + (y & 1 ? 11 : 4), Y + 8, 1, 7); if (r() < .16) px(g, theme.line, X + 5, Y + 1, 6, 6); if (r() < .05) { for (const t of [g, lg]) px(t, theme.win[r() * 3 | 0], X + 4, Y + 3, 7, 9); px(g, theme.fill2, X + 7, Y + 3, 1, 9); } }
      else if (stage === 1) { px(g, theme.fill2, X + 1, Y + 1, 14, 14); if (r() < .4) px(g, theme.line, X, Y + 8, T, 1); else if (r() < .5) px(g, theme.line, X + 8, Y, 1, T); if (r() < .1) for (const t of [g, lg]) px(t, theme.win[r() * 3 | 0], X + 7, Y + 7, 3, 3); }
      else { px(g, theme.fill2, X, Y + 15, T, 1); px(g, theme.fill2, X + 15, Y, 1, T); px(g, theme.line, X, Y, T, 1); px(g, theme.line, X + 2, Y + 3, 1, 1); px(g, theme.line, X + 12, Y + 3, 1, 1); if (r() < .13) px(g, theme.line, X + 4, Y + 6, 8, 5); }
      if (at(x - 1, y) !== SOLID) px(g, theme.line, X, Y, 2, T);
      if (at(x + 1, y) !== SOLID) px(g, theme.fill2, X + 14, Y, 2, T);
      if (at(x, y + 1) !== SOLID) px(g, theme.line, X, Y + 14, T, 2);
      if (y > 0 && at(x, y - 1) !== SOLID) { px(g, theme.top2, X, Y, T, 5); for (const t of [g, lg]) px(t, theme.top, X, Y, T, 2); if (stage === 1) for (let i = 2; i < 16; i += 5) { px(g, theme.top, X + i, Y + 2, 2, 5); } else for (let i = 0; i < 16; i += 4) px(g, theme.fill, X + i, Y + 4, 2, 1); }
    } else if (k === ONEWAY) { px(g, theme.top2, X, Y, T, 5); for (const t of [g, lg]) px(t, theme.top, X, Y, T, 2); px(g, theme.line, X + 3, Y + 5, 2, 4); px(g, theme.line, X + 11, Y + 5, 2, 4); }
    else if (k === SPIKE) { const up = at(x, y - 1) === SOLID; for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) { const w = j >> 1, yy = up ? Y + 7 - j : Y + 8 + j; for (const t of j < 3 ? [g, lg] : [g]) px(t, j < 3 ? '#ffffff' : theme.spike, X + i * 4 + 2 - (w >> 1), yy, Math.max(1, w), 1); } }
  }
  return [c, l];
}
export function drawSpring(g, x, y, hit) { const h = hit > 0 ? 13 : 7; px(g, '#17133b', x + 1, y + 16 - h - 4, 14, 5); px(g, '#ff79d2', x + 2, y + 16 - h - 3, 12, 3); px(g, '#ffd0f0', x + 2, y + 16 - h - 3, 12, 1); for (let i = 0; i < h; i += 2) px(g, i & 2 ? '#c8d3ff' : '#8090d8', x + 4 + (i & 2), y + 15 - i, 7, 1); }
export function drawMover(g, lg, x, y, w, theme) { px(g, '#0d0b2c', x, y, w, 9); px(g, theme.line, x + 1, y + 2, w - 2, 5); for (const t of [g, lg]) px(t, theme.top, x, y, w, 2); for (let i = 4; i < w - 4; i += 8) for (const t of [g, lg]) px(t, theme.win[2], x + i, y + 5, 3, 1); px(g, theme.top2, x + 4, y + 9, 3, 2); px(g, theme.top2, x + w - 7, y + 9, 3, 2); }
const DRONE = ['....oooooo....', '..oorrrrrroo..', '.orRRrrrrrrro.', 'orRrrrrrrrrrro', 'orrwwrrrrwwrro', 'orrwkrrrrkwrro', 'orrwwrrrrwwrro', '.orrrrrrrrrro.', '..oodddddddoo.', '.o..od..do..o.'];
export function drawDrone(g, lg, x, y, t) {
  const p = { o: '#17133b', r: '#f0467b', R: '#ffb0c8', w: '#fff', k: '#17133b', d: '#8f2465' };
  DRONE.forEach((r, j) => [...r].forEach((ch, i) => ch !== '.' && px(g, p[ch], x + 1 + i, y + 4 + j)));
  const s = (t >> 1) & 1; px(g, '#cfe0ff', x + (s ? 1 : 5), y + 1, s ? 14 : 6, 1); px(g, '#17133b', x + 7, y + 1, 2, 3); px(lg, '#ff79a8', x + 4, y + 8, 2, 3); px(lg, '#ff79a8', x + 11, y + 8, 2, 3);
}
export function drawBit(g, lg, x, y, t, stage) { // 64/256 の粒
  const b = SIN[(t * 4 + x * 3) & 255] >> 7, w = [8, 6, 2, 6][(t >> 3) + x & 3], X = x + 8 - w / 2, c = ['#57f0ff', '#7dffb0', '#ffe27a'][stage];
  px(g, '#17133b', X - 1, y + 3 + b, w + 2, 10); for (const q of [g, lg]) px(q, c, X, y + 4 + b, w, 8); px(g, '#ffffff', X, y + 4 + b, Math.max(1, w >> 2), 5);
}

// 空に浮かぶ「1ピクセル」。16×16 = 256マス。端数のぶんだけ下から光が溜まる。
export function fillMoon(heat, frac) { for (let i = 0; i < 256; i++) heat[i] += ((i < frac ? 1 : 0) - heat[i]) * .045; }
export function drawPixelMoon(g, lg, x, y, heat, theme, k = 4) {
  const n = 16 * k; px(g, theme.moon, x - 2, y - 2, n + 4, n + 4);
  for (let i = 0; i < 256; i++) { const a = heat[i], X = x + (i & 15) * k, Y = y + (15 - (i >> 4)) * k; px(g, (i + (i >> 4)) & 1 ? '#272468' : '#2f2b79', X, Y, k, k); if (a > .02) { g.globalAlpha = lg.globalAlpha = Math.min(1, a); px(g, (i + (i >> 4)) & 1 ? theme.moon : '#ffffff', X, Y, k, k); lg.globalAlpha = a * .55; px(lg, theme.moon, X, Y, k, k); g.globalAlpha = lg.globalAlpha = 1; } }
}

// タイトルロゴ
const LOGO = { 1: ['.##.', '###.', '.##.', '.##.', '.##.', '.##.', '####'], '/': ['....##', '....##', '...##.', '..##..', '.##...', '##....', '##....'], 2: ['#####.', '....##', '....##', '.####.', '##....', '##....', '######'], 5: ['######', '##....', '#####.', '....##', '....##', '....##', '#####.'], 6: ['.####.', '##....', '##....', '#####.', '##..##', '##..##', '.####.'] };
export function drawLogo(cv) {
  const s = '1/256', k = 4, w = [...s].reduce((n, c) => n + LOGO[c][0].length + 1, -1) * k; cv.width = w + 6; cv.height = 7 * k + 8; const g = cv.getContext('2d'), ramp = ['#ffffff', '#fffbd0', '#ffef7a', '#ffd43b', '#ffb02e', '#ff8a3d', '#ff5d6c'];
  for (const pass of [0, 1, 2]) { let X = 2; for (const ch of s) { LOGO[ch].forEach((r, j) => [...r].forEach((b, i) => { if (b !== '#') return; const x = X + i * k, y = 2 + j * k; if (pass === 0) px(g, '#0b0a2a', x - 2, y - 2, k + 4, k + 7); else if (pass === 1) px(g, '#b92b65', x, y + 3, k, k); else { px(g, ch === '/' ? '#57f0ff' : ramp[j], x, y, k, k); if (!LOGO[ch][j - 1] || LOGO[ch][j - 1][i] !== '#') px(g, '#fff', x, y, k, 1); } })); X += (LOGO[ch][0].length + 1) * k; } }
}
