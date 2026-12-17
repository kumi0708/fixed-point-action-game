import { SOLID, ONEWAY, SPIKE, SPRING_TILE, ROWS } from './core.mjs';

// 座標はタイル単位（16px）。x1 は含む。
function build(w, name, en, make) {
  const grid = new Uint8Array(w * ROWS), lv = { w, name, en, grid, bits: [], drones: [], movers: [], checkpoints: [], hints: [], goal: [w - 5, 11] };
  const fill = (x0, y0, x1, y1, k) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) grid[y * w + x] = k; };
  make({
    ground: (x0, x1, y) => fill(x0, y, x1, ROWS - 1, SOLID),
    block: (x0, y0, x1, y1) => fill(x0, y0, x1, y1, SOLID),
    plat: (x0, x1, y) => fill(x0, y, x1, y, ONEWAY),
    spikes: (x0, x1, y) => fill(x0, y, x1, y, SPIKE),
    spring: (x, y) => fill(x, y, x, y, SPRING_TILE),
    bits: (...a) => a.forEach(p => lv.bits.push(p)),
    row: (x0, x1, y, d = 2) => { for (let x = x0; x <= x1; x += d) lv.bits.push([x, y]); },
    drone: (x, y, axis, speed, period, phase = 0) => lv.drones.push({ x, y, axis, speed, period, phase }),
    mover: (x, y, wd, axis, speed, period, phase = 0) => lv.movers.push({ x, y, w: wd, axis, speed, period, phase }),
    wave: (x, y, wd, range, speed, phase) => lv.movers.push({ x, y, w: wd, wave: true, range, speed, phase }),
    check: (x, y) => lv.checkpoints.push([x, y]),
    hint: (x0, x1, ja, e) => lv.hints.push([x0, x1, ja, e]),
    goal: (x, y) => { lv.goal = [x, y]; },
  });
  return lv;
}

export const LEVELS = [
  build(140, '夜の街', 'Night City', b => {
    b.check(3, 11); b.ground(0, 17, 11); b.row(8, 12, 9);
    b.hint(0, 13, '走る速さは 352。1ピクセルは 256。', 'You run at 352. One pixel is 256.');
    b.hint(14, 24, 'ジャンプ。長く押すほど高い。', 'Jump. Hold longer to go higher.');
    b.ground(21, 26, 11); b.bits([19, 8]); b.ground(27, 32, 9); b.ground(36, 47, 11); b.bits([34, 6]);
    b.spikes(41, 42, 10); b.bits([41, 8]); b.check(45, 11);
    b.hint(43, 58, '空中でもう一度長押しすると、端数カット。重力 64 が 0 になる！', 'Press and hold again in mid-air to cut fractions. Gravity 64 is less than one pixel, so it becomes 0!');
    b.row(48, 52, 7); b.ground(53, 70, 11); b.drone(60, 10, 'x', 128, 96);
    b.hint(60, 70, '敵は踏むと倒せる。踏めば端数も満タン。', 'Stomp drones. It refills your fractions.');
    b.ground(71, 76, 9); b.check(72, 9);
    b.hint(71, 79, '上昇中にカットすると、その整数の速さのまま昇り続ける。', 'Cut while rising and you keep climbing at that whole-number speed.');
    b.ground(77, 86, 5); b.bits([75, 5], [76, 4]); b.row(79, 85, 4);
    b.plat(90, 92, 8); b.bits([91, 6]); b.ground(96, 107, 11); b.check(97, 11); b.drone(100, 10, 'x', 160, 64);
    b.spring(106, 10); b.bits([106, 6], [106, 4]);
    b.hint(103, 112, 'バネで高く。頂点でカットすれば、まっすぐ飛べる。', 'Spring up, then cut at the top to fly level.');
    b.block(110, 5, 114, 5); b.row(110, 114, 4); b.row(117, 123, 1); b.ground(126, 139, 11); b.row(127, 131, 9); b.goal(134, 11);
  }),
  build(168, '回路の中', 'Inside the Chip', b => {
    b.check(3, 11); b.ground(0, 13, 11); b.row(7, 11, 9);
    b.hint(0, 12, '光る粒は 64/256。取れば空中でもカットを続けられる。', 'Each glowing bit is 64/256: it keeps your cut going in mid-air.');
    b.row(16, 28, 7); b.ground(31, 42, 11); b.check(32, 11); b.drone(36, 10, 'x', 160, 80);
    b.hint(33, 52, '足場の動きも、整数の足し算。', 'Platforms also move by adding integers.');
    b.mover(44, 10, 3, 'x', 192, 106); b.bits([47, 7], [51, 7]); b.ground(54, 62, 9); b.check(55, 9);
    b.hint(54, 72, '上も下もトゲ。頂点でカットして、まっすぐ。', 'Spikes above and below. Cut at the peak and fly straight.');
    b.block(63, 0, 73, 3); b.spikes(63, 73, 4); b.ground(63, 73, 11); b.spikes(63, 73, 10); b.row(64, 72, 5);
    b.ground(74, 84, 9); b.check(76, 9); b.drone(79, 8, 'x', 192, 64);
    b.mover(87, 5, 3, 'y', 192, 112); b.bits([88, 3]); b.ground(92, 100, 5); b.check(94, 5); b.row(95, 99, 4);
    b.hint(94, 112, '敵から敵へ。踏むたびに満タン。', 'Drone to drone. Every stomp refills you.');
    b.drone(104, 8, 'y', 64, 60); b.drone(109, 8, 'y', 64, 60, 60); b.drone(114, 8, 'y', 64, 60);
    b.bits([106, 5], [111, 5], [116, 6]); b.ground(119, 130, 11); b.check(120, 11);
    b.spikes(125, 126, 10); b.spring(129, 10); b.bits([129, 5], [130, 3]); b.ground(132, 137, 6); b.row(133, 137, 5);
    b.row(140, 150, 2); b.ground(153, 167, 11); b.row(154, 158, 9); b.goal(162, 11);
  }),
  build(184, '重力波の谷', 'Valley of Waves', b => {
    b.check(3, 11); b.ground(0, 12, 11); b.row(6, 10, 9);
    b.hint(0, 18, '足場が波打つ。波の高さも、整数の表から読んでいる。', 'The platforms ride a wave, read from a table of integers.');
    for (let i = 0; i < 5; i++) { b.wave(15 + i * 5, 10, 3, 24, 2, i * 40); b.bits([16 + i * 5, 7]); }
    b.ground(40, 49, 11); b.check(41, 11); b.drone(44, 10, 'x', 192, 60);
    b.ground(50, 55, 8); b.ground(56, 62, 5); b.check(58, 5); b.bits([54, 6], [55, 5]); b.row(57, 61, 4);
    b.hint(56, 78, '谷は深い。粒をつないで飛べ。', 'The valley is deep. Chain the bits and fly.');
    b.row(65, 83, 1); b.plat(74, 76, 10); b.ground(86, 94, 10); b.check(87, 10); b.spikes(90, 91, 9);
    b.block(95, 0, 106, 2); b.spikes(95, 106, 3); b.block(95, 10, 106, 14); b.spikes(97, 106, 9); b.drone(102, 5, 'y', 48, 64); b.row(97, 105, 6);
    b.ground(107, 114, 10); b.check(109, 10); b.spring(113, 9); b.bits([113, 5], [114, 3]);
    b.hint(109, 122, 'もうすぐ、検出器。', 'The detector is close.');
    for (let i = 0; i < 4; i++) { b.wave(118 + i * 6, 8, 2, 32, 3, i * 64); b.bits([119 + i * 6, 4]); }
    b.ground(142, 150, 11); b.check(143, 11); b.drone(153, 9, 'y', 64, 60); b.drone(160, 9, 'y', 64, 60, 60);
    b.hint(143, 170, '最後のひと飛び。', 'One last flight.');
    b.row(154, 166, 7); b.ground(167, 183, 11); b.row(169, 173, 9); b.goal(178, 11);
  }),
];
