// The Kids site: four small steps, one hand to paint (both hands match), and a grown-up to book.
import { config } from './config.js';
import { kidsColors, kidsDesigns, kidsSets } from './collections.js';
import { checkForm, doneHtml, downloadCalendar, orderHtml, payLabel, placeBooking } from './checkout.js';
import { contrast, DESIGNS, esc, FINGERS, nailSvg } from './nails.js';
import { friendSvg } from './friends.js';
import { mountPolicies } from './policies.js';
import { estimate } from './pricing.js';
import { clock, dateKey, longDate, openSlots, parseDate } from './schedule.js';
import * as bookings from './services/bookings.js';
import { payments } from './services/payments.js';
import { $, btn, paint } from './ui.js';

const SAVED = 'nbm.design.kids';
const STEPS = [['look', 'Pick a look'], ['paint', 'Make it yours'], ['day', 'Pick a day'], ['book', 'Get a grown-up']];
const DAYS = 8;
const copy = (nails) => nails.map((n) => ({ ...n }));
const any = (list) => list[Math.floor(Math.random() * list.length)];

let nails = copy(kidsSets[0].nails);
let heroNails = copy(kidsSets[0].nails);
let look = kidsSets[0].id;
let finger = 1;
let step = 'look';
let busy = [];
let showDays = DAYS;
let date = null;
let start = null;
let working = false;
let lastBooking;

const design = () => ({ service: 'kids', shape: 'round', length: 'short', skin: 2, removal: false, nails: [...copy(nails), ...copy(nails)] });
const save = () => { try { localStorage.setItem(SAVED, JSON.stringify(nails)); } catch { /* storage is optional */ } };
const randomNail = () => { const a = any(kidsColors).value; return { design: any(kidsDesigns), a, b: any(kidsColors.filter((c) => c.value !== a)).value, finish: Math.random() < 0.2 ? 'glitter' : 'gloss' }; };

function drawHero() {
  paint($('heroFriends'), heroNails.map((n, f) => btn('friend-btn', 'hello', f, false, friendSvg(n, f), `aria-label="Change the ${FINGERS[f]} friend’s nail"`).replace(/aria-pressed="\w+" /, '')).join(''));
}

function drawLook() {
  paint($('looks'), kidsSets.map((s) => btn('look', 'look', s.id, s.id === look, `<span class="look-nails">${s.nails.map((n, i) => nailSvg(n, 'round', 'short', i)).join('')}</span><b>${esc(s.name)}</b><span>${esc(s.description)}</span>`)).join(''));
}

function drawPaint() {
  const n = nails[finger];
  paint($('friends'), nails.map((x, f) => btn('friend-btn', 'finger', f, f === finger, `${friendSvg(x, f, f === finger, 60)}<span>${FINGERS[f]}</span>`)).join(''));
  const colors = (field, title) => `<fieldset class="group"><legend>${title}</legend><div class="sws">${kidsColors.map((c) => btn('sw', field, c.value, n[field].toUpperCase() === c.value, '', `style="background:${c.value}" title="${c.name}" aria-label="${c.name}"`)).join('')}</div></fieldset>`;
  paint($('paints'), `${colors('a', 'Color')}
    <fieldset class="group"><legend>Picture</legend><div class="tiles">${kidsDesigns.map((k) => btn('tile', 'design', k, n.design === k, `${nailSvg({ ...n, b: n.a === n.b ? contrast(n.a) : n.b, design: k }, 'round', 'short')}<span>${k === 'solid' ? 'Just color' : DESIGNS[k].name}</span>`)).join('')}</div></fieldset>
    ${DESIGNS[n.design].two ? colors('b', 'Picture color') : ''}
    <div class="row">${btn('chip', 'sparkle', '1', n.finish === 'glitter', 'Add sparkle')}<button type="button" class="chip" data-act="copy" data-k="copy">Copy to every finger</button></div>`);
}

function openDays() {
  const { minutes } = estimate(design()), today = new Date(), days = [];
  for (let i = 0; i <= config.bookAheadDays; i++) {
    const key = dateKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() + i));
    const slots = openSlots(key, minutes, busy);
    if (slots.length) days.push({ key, slots });
  }
  return days;
}
function drawDay() {
  const days = openDays();
  const picked = days.find((d) => d.key === date);
  if (!picked) date = start = null;
  else if (!picked.slots.includes(start)) start = null;
  const part = (key, o) => parseDate(key).toLocaleDateString('en-US', o);
  paint($('days'), days.slice(0, showDays).map(({ key }) => btn('dayc', 'date', key, key === date, `<span>${part(key, { weekday: 'short' })}</span><b>${part(key, { day: 'numeric' })}</b><span>${part(key, { month: 'short' })}</span>`, `aria-label="${longDate(key)}"`)).join('') || '<p>No days are open right now. Please check back soon.</p>');
  $('moreDays').hidden = days.length <= showDays;
  paint($('times'), picked ? `<h3>${longDate(date)}</h3><div class="slots">${picked.slots.map((s) => btn('slot', 'slot', s, s === start, clock(s))).join('')}</div>` : '');
  $('toBook').disabled = start === null;
}

function drawBook() {
  $('order').innerHTML = orderHtml(design(), date, start, `<div class="friends mini">${nails.map((n, f) => friendSvg(n, f)).join('')}</div>`);
  $('submit').textContent = payLabel(design());
}

const draw = { look: drawLook, paint: drawPaint, day: drawDay, book: drawBook };
function route(first) {
  const wanted = location.hash.slice(1);
  if (!draw[wanted] && first !== true) return; // an ordinary link such as #policies
  let next = draw[wanted] ? wanted : 'look';
  if (next === 'book' && start === null) { next = 'day'; history.replaceState(null, '', '#day'); }
  step = next;
  $('done').hidden = true;
  $('wizard').dataset.step = step;
  const at = STEPS.findIndex(([k]) => k === step);
  $('steps').innerHTML = STEPS.map(([k, name], i) => `<li ${i === at ? 'aria-current="step"' : ''} class="${i < at ? 'past' : ''}">${i < at ? `<a href="#${k}"><i>${i + 1}</i><span>${name}</span></a>` : `<i>${i + 1}</i><span>${name}</span>`}</li>`).join('');
  document.querySelectorAll('[data-panel]').forEach((el) => { el.hidden = el.dataset.panel !== step; });
  draw[step]();
  if (draw[wanted]) {
    $('wizard').scrollIntoView();
    document.querySelector(`[data-panel="${step}"] h2`).focus({ preventScroll: true });
  }
}
const go = (to) => { if (location.hash === `#${to}`) route(); else location.hash = to; };

const edit = (fn) => { fn(nails[finger]); save(); drawPaint(); };
const actions = {
  hello: (v) => { heroNails[v] = randomNail(); drawHero(); },
  look: (v) => { look = v; nails = copy(kidsSets.find((s) => s.id === v).nails); save(); go('paint'); },
  surprise: () => { look = null; nails = nails.map(randomNail); save(); go('paint'); },
  finger: (v) => { finger = +v; drawPaint(); },
  a: (v) => edit((n) => { n.a = v; if (n.b.toUpperCase() === v) n.b = contrast(v); }),
  b: (v) => edit((n) => { n.b = v; }),
  design: (v) => edit((n) => { n.design = v; if (n.a.toUpperCase() === n.b.toUpperCase()) n.b = contrast(n.a); }),
  sparkle: () => edit((n) => { n.finish = n.finish === 'glitter' ? 'gloss' : 'glitter'; }),
  copy: () => { nails = nails.map(() => ({ ...nails[finger] })); save(); drawPaint(); },
  date: (v) => { date = v; start = null; drawDay(); },
  slot: (v) => { start = +v; $('formError').textContent = ''; drawDay(); },
  more: () => { showDays += DAYS; drawDay(); },
  go,
  calfile: () => downloadCalendar(lastBooking),
  again: () => go('look'),
};
document.addEventListener('click', (e) => {
  const el = e.target.closest('button[data-act]');
  if (el && !working) actions[el.dataset.act](el.dataset.v);
});

$('form').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (working) return;
  const error = $('formError');
  error.textContent = checkForm(e.target);
  if (error.textContent) return;
  working = true;
  $('submit').disabled = true;
  $('submit').textContent = 'Processing the deposit…';
  try {
    lastBooking = await placeBooking({ form: e.target, site: 'kids', date, start, design: design() });
    date = start = null;
    document.querySelectorAll('[data-panel]').forEach((el) => { el.hidden = true; });
    $('done').innerHTML = doneHtml(lastBooking);
    $('done').hidden = false;
    $('wizard').scrollIntoView();
    $('done').focus({ preventScroll: true });
  } catch (err) { error.textContent = err.message; }
  working = false;
  $('submit').disabled = false;
  busy = await bookings.listBusy();
  if (start !== null) {
    if (openSlots(date, estimate(design()).minutes, busy).includes(start)) drawBook();
    else { start = null; go('day'); }
  }
});

try {
  const saved = JSON.parse(localStorage.getItem(SAVED));
  if (saved?.length === 5 && saved.every((n) => kidsDesigns.includes(n.design) && n.a && n.b)) { nails = saved; look = null; }
} catch { /* start fresh */ }
mountPolicies();
busy = await bookings.listBusy();
payments.mount($('payment'));
drawHero();
addEventListener('hashchange', route);
route(true);
