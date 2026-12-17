// 効果音とBGM。端数カット中は、音の波形も段に丸める。
let ac, master, crush, dry, wet, hiss, timer = 0, beat = 0, at = 0, muted = false;
export function wake() {
  if (!ac) {
    try { ac = new AudioContext(); } catch { return; }
    master = ac.createGain(); master.gain.value = muted ? 0 : .3; master.connect(ac.destination);
    crush = ac.createWaveShaper(); crush.curve = Float32Array.from({ length: 1024 }, (_, i) => Math.round((i / 511.5 - 1) * 5) / 5);
    dry = ac.createGain(); wet = ac.createGain(); wet.gain.value = 0; dry.connect(master); crush.connect(wet).connect(master);
    hiss = ac.createBuffer(1, 24000, 48000); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  ac.resume();
}
export function mute(v) { muted = v; if (ac) master.gain.value = v ? 0 : .3; }
export function cutSound(on) { if (!ac) return; const t = ac.currentTime; dry.gain.setTargetAtTime(on ? .15 : 1, t, .01); wet.gain.setTargetAtTime(on ? .8 : 0, t, .01); }
function tone(f, t, len, vol, slide = 1, type = 'square', bgm) {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide !== 1) o.frequency.exponentialRampToValueAtTime(f * slide, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(g); if (bgm) { g.connect(dry); g.connect(crush); } else g.connect(master); o.start(t); o.stop(t + len + .02);
}
function noise(t, len, vol, cut, bgm) { const n = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(); n.buffer = hiss; f.type = 'lowpass'; f.frequency.value = cut; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + len); n.connect(f).connect(g).connect(bgm ? dry : master); n.start(t); n.stop(t + len); }
export function sfx(k, v = 0) {
  if (!ac || muted) return; const t = ac.currentTime;
  if (k === 'jump') tone(260, t, .16, .16, 2.2); else if (k === 'land') noise(t, .07, .22, 900);
  else if (k === 'cut') { [0, 1, 2, 3].forEach(i => tone(440 * (i + 1), t + i * .028, .05, .12)); }
  else if (k === 'bit') tone(660 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16][v & 7] / 12), t, .12, .12, 1.01);
  else if (k === 'stomp') { noise(t, .16, .4, 2600); tone(200, t, .16, .25, 2.6); } else if (k === 'spring') tone(180, t, .32, .22, 4.5, 'triangle');
  else if (k === 'die') { noise(t, .35, .4, 1800); tone(520, t, .42, .22, .15); } else if (k === 'empty') tone(150, t, .15, .16, .6);
  else if (k === 'check') [0, 7, 12].forEach((n, i) => tone(523 * 2 ** (n / 12), t + i * .07, .16, .12));
  else if (k === 'goal') [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => tone(392 * 2 ** (n / 12), t + i * .08, .3, .15));
  else if (k === 'chirp') { tone(45, t, 1.8, .5, 16, 'sine'); noise(t + 1.7, .8, .25, 900); }
}
const CH = [[0, 4, 7, 11], [-3, 0, 4, 7], [-7, -3, 0, 4], [-5, -1, 2, 7]], LEAD = [12, 0, 0, 14, 0, 16, 0, 0, 19, 0, 16, 0, 14, 0, 12, 0, 11, 0, 0, 12, 0, 14, 0, 7, 0, 0, 9, 0, 11, 0, 0, 0];
export function music(stage) { // -1 で停止
  clearInterval(timer); if (stage < 0 || !ac) return; beat = 0; at = ac.currentTime + .08;
  timer = setInterval(() => {
    if (at < ac.currentTime - .5) at = ac.currentTime;
    while (at < ac.currentTime + .18) {
      const root = [130.8, 116.5, 146.8][stage], c = CH[beat >> 4 & 3], s = beat & 15, d = [.118, .112, .108][stage], n = (v, o) => root * o * 2 ** (v / 12);
      if (s % 4 !== 1) tone(n(c[0] + (s % 4 === 3 ? 12 : 0), .5), at, .14, .3, 1, 'triangle', true);
      tone(n(c[(beat * 3) & 3], 2), at, .07, .035, 1, 'square', true);
      const l = LEAD[beat & 31]; if (l && beat & 64) tone(n(l, 2), at, .22, .07, 1, 'square', true);
      if (s % 8 === 0) tone(140, at, .12, .45, .25, 'sine', true); if (s % 8 === 4) noise(at, .11, .18, 5000, true); else if (s & 1) noise(at, .025, .07, 9000, true);
      beat++; at += d;
    }
  }, 40);
}
