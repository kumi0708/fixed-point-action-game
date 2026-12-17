import test from 'node:test';
import assert from 'node:assert/strict';
import { create, step, expand, pack, toPixel, dropFraction, quantize, jumpArc, RUN, GRAVITY, JUMP, R, J, C } from '../docs/js/core.mjs';
import { LEVELS } from '../docs/js/levels.mjs';
import { DEMO } from '../docs/js/demo.mjs';

const play = (lv, inputs) => { const s = create(lv); for (const i of inputs) step(s, i, lv); return s; };

test('1.375px と 0.25px は 352 と 64 になる', () => { assert.equal(1.375 * 256, RUN); assert.equal(.25 * 256, GRAVITY); });
test('3フレームで表示は4px。端数を捨てると3px', () => { assert.deepEqual([0, 1, 2, 3].map(n => toPixel(n * RUN)), [0, 1, 2, 4]); assert.equal(toPixel(quantize(RUN, 0) * 3), 3); });
test('端数を捨てると重力は0。負の値も0へ向かって切る', () => { assert.equal(dropFraction(GRAVITY), 0); assert.equal(dropFraction(-300), -256); assert.equal(dropFraction(-255) + 0, 0); });
test('ゲームの走者は毎フレーム352進む', () => { const s = create(LEVELS[0]), x = s.x; for (let i = 0; i < 8; i++) step(s, R, LEVELS[0]); assert.equal(s.x - x, 352 * 8); });
test('頂点でカットすると高さが変わらず、端数も0のまま', () => {
  const lv = LEVELS[0], s = create(lv); step(s, J, lv); while (s.vy < -200) step(s, J, lv);
  step(s, R | C, lv); const y = s.y; for (let i = 0; i < 30; i++) { step(s, R | C, lv); assert.equal(s.y, y); assert.equal(s.x & 255, 0); }
});
test('空中でもう一度長押しするとカットが始まり、離すと終わる', () => { const lv = LEVELS[0], s = create(lv); for (let i = 0; i < 10; i++) step(s, J, lv); step(s, 0, lv); step(s, J, lv); assert.equal(s.cut, true); step(s, 0, lv); assert.equal(s.cut, false); });
test('更新順でジャンプの高さが変わる', () => { const h = o => -Math.min(...jumpArc({ jump: -JUMP, gravity: GRAVITY, order: o })); assert.ok(h('x') > h('v')); });
for (const [i, lv] of LEVELS.entries()) test(`ステージ${i + 1}: 記録した入力だけで完走し、2回とも完全に一致する`, () => {
  const a = play(lv, expand(DEMO[i])), b = play(lv, expand(pack(expand(DEMO[i])))); assert.ok(a.done); assert.equal(a.misses, 0); assert.deepEqual(a, b);
  for (const v of [a.x, a.y, a.vx, a.vy]) assert.ok(Number.isInteger(v));
  for (const [x, y] of lv.checkpoints) assert.notEqual(lv.grid[y * lv.w + x], 0);
});
