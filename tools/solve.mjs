// 全ステージをビームサーチで走破し、デモ用の入力記録を作る。ステージが本当にクリアできる証明にもなる。
import { writeFileSync } from 'node:fs';
import { create, clone, step, pack, L, R, J, C } from '../docs/js/core.mjs';
import { LEVELS } from '../docs/js/levels.mjs';
const ACTIONS = [R, R | J, R | C, 0, C, J, L], HOLD = 5, WIDTH = 900;
const out = [];
for (const [n, lv] of LEVELS.entries()) {
  let beam = [{ s: create(lv), p: null, a: 0, score: 0 }], best = null, far = 0;
  for (let k = 0; k < 1000 && !best; k++) {
    const seen = new Map();
    for (const node of beam) for (const a of ACTIONS) {
      const s = clone(node.s); let dead = false;
      for (let i = 0; i < HOLD; i++) { step(s, a, lv); if (s.dead) { dead = true; break; } if (s.done) break; }
      if (dead) continue;
      const score = (s.x >> 8) + s.count * 34 + (s.ground ? 6 : 0) + s.energy / 32;
      const next = { s, p: node, a, score };
      if (s.done) { if (!best || score > best.score) best = next; continue; }
      const key = `${s.x >> 11},${s.y >> 11},${s.vy >> 8},${s.energy >> 5},${s.ground},${s.prev & J}`;
      const old = seen.get(key); if (!old || old.score < score) seen.set(key, next);
    }
    beam = [...seen.values()].sort((a, b) => b.score - a.score).slice(0, WIDTH);
    for (const b of beam) far = Math.max(far, b.s.x >> 12);
    if (!beam.length) break;
  }
  if (!best) { console.error(`ステージ${n + 1}: 到達 x=${far} で行き止まり`); process.exitCode = 1; out.push([]); continue; }
  const inputs = []; for (let b = best; b.p; b = b.p) for (let i = 0; i < HOLD; i++) inputs.unshift(b.a);
  inputs.length = best.s.t; out.push(pack(inputs));
  console.log(`ステージ${n + 1}: ${(best.s.t / 60).toFixed(2)}秒 粒 ${best.s.count}/${lv.bits.length}`);
}
writeFileSync(new URL('../docs/js/demo.mjs', import.meta.url), '// tools/solve.mjs が生成。[入力, フレーム数, …] の記録。\nexport const DEMO = ' + JSON.stringify(out) + ';\n');
