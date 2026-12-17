import { $, setLang, isEn, tr, onLang } from './dom.mjs';
import * as game from './game.mjs';
import * as lab from './lab.mjs';
import * as how from './how.mjs';
import { mute, wake } from './audio.mjs';
import { drawLogo, drawHero, canvas } from './art.mjs';

drawLogo($('logo')); let muted = false;
{ const [c, g] = canvas(32, 32); drawHero(g, 'run', 1, 15, 30); $('icon').href = c.toDataURL(); }
function route() {
  const h = location.hash, v = h.startsWith('#/lab') ? 'lab' : h.startsWith('#/how') ? 'how' : 'play';
  for (const n of ['play', 'lab', 'how']) { $(n).hidden = n !== v; $('tab-' + n).toggleAttribute('aria-current', n === v); }
  game.visible(v === 'play'); lab.visible(v === 'lab', h.endsWith('/jump') ? 'jump' : 'race'); how.visible(v === 'how'); scrollTo(0, 0);
}
const label = () => { $('mute').textContent = muted ? tr('音 オフ', 'Sound off') : tr('音 オン', 'Sound on'); $('mute').setAttribute('aria-pressed', String(!muted)); $('lang').textContent = isEn() ? '日本語' : 'English'; };
onLang(label);
$('mute').onclick = () => { muted = !muted; wake(); mute(muted); label(); $('mute').blur(); };
$('lang').onclick = () => setLang(!isEn());
$('start').onclick = () => game.start(0); $('watch').onclick = () => game.start(0, 'watch');
for (const b of document.querySelectorAll('[data-stage]')) b.onclick = () => game.start(+b.dataset.stage);
$('pause').onclick = () => game.pause(); $('resume').onclick = () => game.pause(false); $('retry').onclick = game.again; $('quit').onclick = $('home').onclick = game.title; $('next').onclick = game.next; $('again').onclick = game.again;
addEventListener('hashchange', route);
let en = false; try { en = localStorage.getItem('one256.lang') === 'en'; } catch { /* 既定は日本語 */ }
setLang(en); game.init(); lab.init(); how.init(); route();
