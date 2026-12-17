// ゲームの物理。位置・速度・重力はすべて「1px = 256」の整数で持つ。
export const ONE = 256;
export const RUN = 352;        // 1.375 px/frame
export const GRAVITY = 64;     // 0.25 px/frame²
export const JUMP = -1248;     // -4.875 px/frame
export const MAX_FALL = 1536;
export const SPRING = -1920;
export const STOMP = -1088;
export const PW = 10, PH = 18, T = 16, ROWS = 15;
export const L = 1, R = 2, J = 4, C = 8;
export const SOLID = 1, ONEWAY = 2, SPIKE = 3, SPRING_TILE = 4;

// 表示するピクセル。256 = 2^8 なので、右へ8ビットずらすだけで整数部になる。
export const toPixel = n => n >> 8;
// 小数部を捨てる（0に近いほうの整数へ）。
export const dropFraction = n => (n < 0 ? -((-n >> 8) << 8) : (n >> 8) << 8);

export const SIN = Int16Array.from({ length: 256 }, (_, i) => Math.round(Math.sin(i * Math.PI / 128) * 256));

// 動く足場と敵の位置。時刻だけで決まるので、保存する状態がいらない。
export function mover(m, t) {
  if (m.wave) return [m.x * T * ONE, m.y * T * ONE + SIN[(t * m.speed + m.phase) & 255] * m.range];
  const p = m.period, k = (t + m.phase) % (2 * p), d = (k < p ? k : 2 * p - k) * m.speed;
  return [m.x * T * ONE + (m.axis === 'x' ? d : 0), m.y * T * ONE + (m.axis === 'y' ? d : 0)];
}

export function create(level) {
  const [sx, sy] = level.checkpoints[0];
  return {
    t: 0, x: sx * T * ONE, y: sy * T * ONE - PH * ONE, vx: 0, vy: 0, face: 1, ground: true, ride: -1,
    coyote: 0, buffer: 0, prev: 0, airJump: false, cut: false, spent: false, energy: 256, rising: false,
    dead: 0, done: false, misses: 0, cp: 0, count: 0,
    got: new Uint8Array(level.bits.length), killed: new Uint8Array(level.drones.length), events: [],
  };
}
export const clone = s => ({ ...s, got: s.got.slice(), killed: s.killed.slice(), events: [] });

export function tileAt(level, tx, ty) {
  if (tx < 0 || tx >= level.w) return SOLID;
  if (ty < 0 || ty >= ROWS) return 0;
  return level.grid[ty * level.w + tx];
}

const overlap = (ax, ay, aw, ah, bx, by, bw, bh) => ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;

function die(s) { s.dead = 36; s.misses++; s.cut = false; s.events.push('die'); }

export function step(s, input, level) {
  s.events.length = 0;
  const pressed = input & ~s.prev;
  s.prev = input; 
  if (s.done) return s;
  s.t++;
  if (s.dead) {
    if (--s.dead === 0) {
      const [cx, cy] = level.checkpoints[s.cp];
      Object.assign(s, { x: cx * T * ONE, y: (cy * T - PH) * ONE, vx: 0, vy: 0, ground: true, ride: -1, energy: 256, cut: false, airJump: false, rising: false, buffer: 0, face: 1 });
      s.killed.fill(0); s.events.push('respawn');
    }
    return s;
  }
  if (s.ride >= 0) { // 足場に乗っている間は一緒に動く
    const [ax] = mover(level.movers[s.ride], s.t - 1), [bx, by] = mover(level.movers[s.ride], s.t);
    s.x += bx - ax; s.y = by - PH * ONE;
  }
  const dir = (input & R ? 1 : 0) - (input & L ? 1 : 0);
  if (dir) s.face = dir;
  s.vx = dir * RUN;

  s.coyote = s.ground ? 6 : Math.max(0, s.coyote - 1);
  s.buffer = pressed & J ? 6 : Math.max(0, s.buffer - 1);
  if (!(input & J)) s.airJump = false;
  if (s.buffer && s.coyote) {
    s.vy = JUMP; s.ground = false; s.coyote = s.buffer = 0; s.rising = true; s.airJump = false; s.events.push('jump');
  } else if (pressed & J && !s.ground) s.airJump = true;
  if (pressed & (J | C)) s.spent = false;

  const want = (input & C) || s.airJump, was = s.cut;
  s.cut = !s.ground && !!want && !s.spent && s.energy > 0;
  if (s.cut && !was) { // 端数カット開始：位置・速度の下位バイトを捨てる
    s.x = s.x & ~255; s.y = s.y & ~255; s.vy = dropFraction(s.vy); s.rising = false; s.events.push('cut');
  }
  if (s.cut) {
    s.vx = dropFraction(s.vx);
    s.vy += dropFraction(GRAVITY); // 64/256 の整数部は 0。だから落ちない
    s.energy -= 2 + 4 * (Math.abs(s.vy) >> 8);
    if (s.energy <= 0) { s.energy = 0; s.spent = true; s.events.push('empty'); }
  } else {
    if (s.rising && s.vy < -ONE && !(input & J)) s.vy = -ONE; // 早く離すと低いジャンプ
    if (s.vy >= 0) s.rising = false;
    s.vy = Math.min(MAX_FALL, s.vy + GRAVITY); // 速度を先に足す
  }

  // 横方向
  s.x += s.vx;
  const y0 = toPixel(s.y), y1 = toPixel(s.y + PH * ONE - 1);
  if (s.vx) {
    const edge = s.vx > 0 ? s.x + PW * ONE - 1 : s.x, tx = Math.floor(edge / (T * ONE));
    for (let ty = Math.floor(y0 / T); ty <= Math.floor(y1 / T); ty++) if (tileAt(level, tx, ty) === SOLID) {
      s.x = s.vx > 0 ? (tx * T - PW) * ONE : (tx + 1) * T * ONE; break;
    }
  }

  // 縦方向
  const wasGround = s.ground, before = s.y + PH * ONE;
  s.y += s.vy; s.ground = false; s.ride = -1;
  const xa = Math.floor(s.x / (T * ONE)), xb = Math.floor((s.x + PW * ONE - 1) / (T * ONE));
  if (s.vy >= 0) {
    const bottom = s.y + PH * ONE, ty = Math.floor((bottom - 1) / (T * ONE)), top = ty * T * ONE;
    let land = false, spring = false;
    for (let tx = xa; tx <= xb; tx++) {
      const k = tileAt(level, tx, ty);
      if (k === SOLID || ((k === ONEWAY || k === SPRING_TILE) && before <= top)) { land = true; if (k === SPRING_TILE) spring = true; }
    }
    if (land) {
      s.y = top - PH * ONE;
      if (spring) { s.vy = SPRING; s.energy = 256; s.cut = false; s.events.push('spring'); }
      else { s.ground = true; s.vy = 0; }
    } else for (let i = 0; i < level.movers.length; i++) {
      const m = level.movers[i], [mx, my] = mover(m, s.t), [, py] = mover(m, s.t - 1);
      if (s.x + PW * ONE > mx && s.x < mx + m.w * T * ONE && bottom >= my && before <= py + ONE * 2) {
        s.y = my - PH * ONE; s.vy = 0; s.ground = true; s.ride = i; break;
      }
    }
  } else {
    const ty = Math.floor(s.y / (T * ONE));
    for (let tx = xa; tx <= xb; tx++) if (tileAt(level, tx, ty) === SOLID) { s.y = (ty + 1) * T * ONE; s.vy = 0; s.rising = false; s.events.push('bump'); break; }
  }
  if (s.ground) {
    if (!wasGround) s.events.push('land');
    s.cut = false; s.airJump = false; s.spent = false; s.energy = Math.min(256, s.energy + 24);
  }

  // 当たり判定（表示と同じ整数ピクセルで行う）
  const px = toPixel(s.x), py = toPixel(s.y);
  for (let ty = Math.floor(py / T); ty <= Math.floor((py + PH - 1) / T); ty++)
    for (let tx = Math.floor(px / T); tx <= Math.floor((px + PW - 1) / T); tx++)
      if (tileAt(level, tx, ty) === SPIKE) {
        const up = tileAt(level, tx, ty - 1) === SOLID;
        if (overlap(px + 2, py + 2, PW - 4, PH - 2, tx * T + 2, ty * T + (up ? 0 : 7), 12, 9)) { die(s); return s; }
      }
  if (py > ROWS * T + 20) { die(s); return s; }
  for (let i = 0; i < level.drones.length; i++) if (!s.killed[i]) {
    const [dx, dy] = mover(level.drones[i], s.t), ax = toPixel(dx), ay = toPixel(dy);
    if (overlap(px, py, PW, PH, ax + 1, ay + 2, 14, 11)) {
      if (s.vy > 0 && py + PH <= ay + 10) { s.killed[i] = 1; s.vy = STOMP; s.ground = false; s.energy = 256; s.cut = false; s.airJump = false; s.events.push('stomp:' + i); }
      else { die(s); return s; }
    }
  }
  for (let i = 0; i < level.bits.length; i++) if (!s.got[i]) {
    const [bx, by] = level.bits[i];
    if (overlap(px - 5, py - 5, PW + 10, PH + 10, bx * T + 3, by * T + 3, 10, 10)) { s.got[i] = 1; s.count++; s.energy = Math.min(256, s.energy + 64); s.events.push('bit:' + i); }
  }
  for (let i = s.cp + 1; i < level.checkpoints.length; i++) if (px >= level.checkpoints[i][0] * T && s.ground) { s.cp = i; s.events.push('check'); }
  if (px + PW > level.goal[0] * T + 4 && py + PH > (level.goal[1] - 3) * T) { s.done = true; s.events.push('goal'); }
  return s;
}

// 入力の記録を [入力, フレーム数] の並びで持つ。整数の物理なので、同じ入力なら必ず同じ結果になる。
export function expand(runs) { const a = []; for (let i = 0; i < runs.length; i += 2) for (let k = 0; k < runs[i + 1]; k++) a.push(runs[i]); return a; }
export function pack(inputs) { const a = []; for (const v of inputs) if (a.length && a.at(-2) === v) a[a.length - 1]++; else a.push(v, 1); return a; }

// ラボ用：小数部が bits ビットしかない世界での値。256分の1単位で返す。
export const quantize = (n, bits) => { const s = 8 - bits; return n < 0 ? -((-n >> s) << s) : (n >> s) << s; };
// order: 'v' 速度を先に更新 / 'x' 位置を先に更新
export function jumpArc({ jump, gravity, bits = 8, order = 'v', frames = 240 }) {
  let y = 0, v = quantize(-jump, bits); const g = quantize(gravity, bits), out = [0];
  for (let i = 0; i < frames; i++) {
    if (order === 'v') { v += g; y += v; } else { y += v; v += g; }
    if (y >= 0) { out.push(0); break; }
    out.push(y);
  }
  return out;
}
