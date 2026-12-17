export const $ = id => document.getElementById(id);
let en = false; const subs = [], original = new Map();
export const tr = (ja, e) => en ? e : ja;
export const isEn = () => en;
export const onLang = f => subs.push(f);
export function setLang(v) {
  en = v; document.documentElement.lang = v ? 'en' : 'ja';
  for (const e of document.querySelectorAll('[data-en]')) { if (!original.has(e)) original.set(e, e.innerHTML); e.innerHTML = v ? e.dataset.en : original.get(e); }
  try { localStorage.setItem('one256.lang', v ? 'en' : 'ja'); } catch { /* 保存できなくても動く */ }
  subs.forEach(f => f());
}
// 表示幅に合わせた整数倍のドット絵キャンバス
export function pixelView(cv, unit) {
  const b = cv.getBoundingClientRect(), d = Math.min(3, devicePixelRatio || 1), k = Math.max(1, Math.round(b.width * d / unit)), w = Math.ceil(b.width * d / k), h = Math.ceil(b.height * d / k);
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } const g = cv.getContext('2d'); g.imageSmoothingEnabled = false; return [g, w, h];
}
