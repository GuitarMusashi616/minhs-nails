import { config } from './config.js';
import { DESIGNS, designInfo, esc, FINGERS, handSvg, nailSvg, photoSwatches, POLISHES, SHAPES, SKINS } from './nails.js';
import { duration, estimate, money } from './pricing.js';
import { clock, dateKey, longDate, openSlots, parseDate } from './schedule.js';
import { loadCatalog, nailsFor } from './catalog.js';
import * as bookings from './services/bookings.js';
import { payments } from './services/payments.js';

const $ = (id) => document.getElementById(id);
const SAVED = 'nbm.design';
const plain = () => ({ design: 'solid', a: '#F4C6CF', b: '#FFFFFF', finish: 'gloss' });

let catalog = [];
let theme = 'All';
let hero = 0;
let design = { shape: 'almond', length: 'medium', skin: 2, removal: false, nails: Array.from({ length: 10 }, plain) };
let selected = new Set([3]);
let several = false;
let side = 0;
let busy = [];
let month = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
let date = null;
let start = null;
let working = false;

// Redraws an area without losing keyboard focus.
function paint(el, html) {
  const key = el.contains(document.activeElement) ? document.activeElement.dataset.k : null;
  el.innerHTML = html;
  if (key) el.querySelector(`[data-k="${CSS.escape(key)}"]`)?.focus({ preventScroll: true });
}
const btn = (cls, act, value, on, label, extra = '') =>
  `<button type="button" class="${cls}" data-act="${act}" data-v="${esc(value)}" data-k="${act}:${esc(value)}" aria-pressed="${Boolean(on)}" ${extra}>${label}</button>`;
const setDesign = (set) => ({ ...design, shape: set.shape, length: set.length, nails: nailsFor(set) });

function drawHero() {
  const picks = catalog.slice(0, 6);
  if (!picks.length) return;
  $('heroHand').innerHTML = handSvg({ ...setDesign(picks[hero]), skin: 2 }, 1, new Set(), { sharp: 2, still: true, label: `Hand wearing the ${picks[hero].name} set` });
  paint($('heroSets'), picks.map((s, i) => btn('', 'hero', i, i === hero, esc(s.name))).join(''));
}

function drawCatalog() {
  const themes = ['All', ...new Set(catalog.map((s) => s.theme))];
  if (!themes.includes(theme)) theme = 'All';
  paint($('themes'), themes.map((t) => btn('chip', 'theme', t, t === theme, esc(t))).join(''));
  const tints = ['#FDEDF1', '#E4EEF8', '#FBF0C9', '#E6EFD9', '#ECE4F6'];
  paint($('sets'), catalog.filter((s) => theme === 'All' || s.theme === theme).map((s) => {
    const art = s.photo ? `<img src="${esc(s.photo)}" alt="${esc(s.name)} nails by Minh" loading="lazy">`
      : handSvg({ ...setDesign(s), skin: catalog.indexOf(s) % SKINS.length }, 1, new Set(), { box: [82, 96, 300, 199], still: true, label: `Hand wearing the ${s.name} set` });
    const tag = s.draft ? 'Draft, only on this device' : s.sample ? 'Sample idea' : '';
    return `<article class="set"><div class="set-art" style="--bg:${tints[catalog.indexOf(s) % 5]}">${art}${tag && `<span class="tag">${tag}</span>`}</div>
      <h3>${esc(s.name)}</h3><p>${esc(s.description)}</p>
      <div class="set-foot"><button type="button" class="btn line small" data-act="use" data-v="${esc(s.id)}" aria-label="Customize ${esc(s.name)}">Customize</button></div></article>`;
  }).join('') || '<p>No designs here yet.</p>');
}

const selectionName = () => {
  if (selected.size === 10) return 'all nails';
  if (selected.size === 1) { const [i] = selected; return `${i < 5 ? 'left' : 'right'} ${FINGERS[i % 5]}`; }
  return `${selected.size} nails`;
};

function drawDesigner() {
  const first = design.nails[Math.min(...selected)];
  const photo = photoSwatches.has(first.design);
  const all = selected.size === 10;
  const isHand = (h) => selected.size === 5 && [...selected].every((i) => Math.floor(i / 5) === h);

  paint($('selectbar'), `<span class="sides">${btn('chip', 'side', 0, side === 0, 'Left')}${btn('chip', 'side', 1, side === 1, 'Right')}</span>` +
    btn('chip', 'select', 'all', all, 'All nails') + btn('chip', 'select', 'hand', isHand(side), 'This hand') +
    btn('chip', 'mirror', side, false, `Copy ${side ? 'right to left' : 'left to right'}`) +
    `<label><input type="checkbox" data-act="several" data-k="several" ${several ? 'checked' : ''}> Pick several</label>`);
  paint($('hands'), [0, 1].map((h) => handSvg(design, h, selected).replace('class="hand"', `class="hand ${h === side ? '' : 'off'}"`)).join(''));

  $('closeup').innerHTML = nailSvg(first, design.shape, design.length, Math.min(...selected) % 5, 2.4) + '<span>Close-up</span>';

  const tile = (key) => { const d = designInfo(key); return btn('tile', 'design', key, first.design === key, `${nailSvg({ ...first, tint: null, gem: false, b: first.a === first.b ? contrast(first.a) : first.b, design: key }, design.shape, 'short')}<span>${esc(d.name)}</span>`); };
  const colors = (field, title) => `<fieldset class="group"><legend>${title}</legend><div class="sws">${POLISHES.map((p) => btn('sw', field, p.value, first[field]?.toUpperCase() === p.value.toUpperCase(), '', `style="background:${p.value}" title="${p.name}" aria-label="${p.name}"`)).join('')}</div>
    <div class="custom"><label class="check"><input type="color" data-act="${field}" data-k="${field}:custom" value="${first[field] || '#EE86A2'}"> Mix your own</label>${field === 'tint' && first.tint ? '<button type="button" class="link" data-act="tint" data-v="">Use original colors</button>' : ''}</div></fieldset>`;

  paint($('controls'), `
    <fieldset class="group"><legend>Shape</legend><div class="opts">${Object.entries(SHAPES).map(([k, n]) => btn('chip', 'shape', k, design.shape === k, n)).join('')}</div></fieldset>
    <fieldset class="group"><legend>Length</legend><div class="opts">${Object.entries(config.lengths).map(([k, l]) => btn('chip', 'length', k, design.length === k, `${l.name}`)).join('')}</div></fieldset>
    ${photoSwatches.size ? `<fieldset class="group"><legend>From Minh’s photos</legend><div class="tiles">${[...photoSwatches.keys()].map(tile).join('')}</div></fieldset>` : ''}
    <fieldset class="group"><legend>Design <small>for ${selectionName()}</small></legend><div class="tiles">${Object.keys(DESIGNS).map(tile).join('')}</div></fieldset>
    ${photo ? colors('tint', 'Recolor this design') : colors('a', 'Base color') + (DESIGNS[first.design]?.two ? colors('b', 'Art color') : '')}
    <fieldset class="group"><legend>Finish</legend><div class="opts">${Object.entries(config.finishes).map(([k, f]) => btn('chip', 'finish', k, first.finish === k, `${f.name}`)).join('')}${btn('chip', 'gem', 'gem', first.gem, config.gem.name)}</div></fieldset>
    <div class="two"><fieldset class="group"><legend>Preview skin tone</legend><div class="opts">${SKINS.map(([n, c], i) => btn('skin', 'skin', i, design.skin === i, '', `style="background:${c}" aria-label="${n}" title="${n}"`)).join('')}</div></fieldset>
    <fieldset class="group"><legend>Wearing a set now?</legend><label class="check"><input type="checkbox" data-act="removal" data-k="removal" ${design.removal ? 'checked' : ''}> Yes, remove it first</label></fieldset></div>
    <div><button type="button" class="link" data-act="reset">Start over</button></div>`);
}

const contrast = (c) => (parseInt(c.slice(1, 3), 16) + parseInt(c.slice(3, 5), 16) + parseInt(c.slice(5, 7), 16) > 600 ? '#B80F33' : '#FFFFFF');

function changed() {
  try { localStorage.setItem(SAVED, JSON.stringify(design)); } catch { /* storage is optional */ }
  drawDesigner();
  drawBooking();
}

function drawBooking() {
  const { minutes } = estimate(design);
  const today = new Date();
  const thisMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  const last = new Date(today.getFullYear(), today.getMonth(), today.getDate() + config.bookAheadDays);
  const next = new Date(month.getFullYear(), month.getMonth() + 1, 1);
  const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  let days = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => `<span>${d}</span>`).join('') + '<i></i>'.repeat(month.getDay());
  for (let d = 1; d <= count; d++) {
    const key = dateKey(new Date(month.getFullYear(), month.getMonth(), d));
    const free = openSlots(key, minutes, busy).length;
    days += btn('day', 'date', key, key === date, d, `${free ? '' : 'disabled'} aria-label="${longDate(key)}, ${free ? `${free} times open` : 'unavailable'}"`);
  }
  paint($('calendar'), `<div class="cal-head"><button type="button" data-act="month" data-v="-1" data-k="prev" aria-label="Previous month" ${month <= thisMonth ? 'disabled' : ''}>‹</button><h3 aria-live="polite">${month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</h3><button type="button" data-act="month" data-v="1" data-k="next" aria-label="Next month" ${next > last ? 'disabled' : ''}>›</button></div><div class="days">${days}</div>`);

  const slots = date ? openSlots(date, minutes, busy) : [];
  const lost = start !== null && !slots.includes(start);
  if (lost) start = null;
  paint($('times'), date
    ? `<h3>${longDate(date)}</h3>${lost ? '<p>Your earlier time no longer fits this set. Pick another.</p>' : ''}${slots.length ? `<div class="slots">${slots.map((s) => btn('slot', 'slot', s, s === start, clock(s))).join('')}</div>` : '<p>Nothing long enough is open this day. Try another date.</p>'}`
    : '<h3>Start time</h3><p>Pick a date to see open times.</p>');
  $('chosen').textContent = start === null ? '' : `${longDate(date)} at ${clock(start)}`;
  $('toCheckout').disabled = start === null;
}

// Checkout is the only place customers see price and duration.
function drawCheckout() {
  const e = estimate(design);
  $('order').innerHTML = `<div class="order-hands">${[0, 1].map((h) => handSvg(design, h, new Set(), { box: [-45, 60, 415, 400], still: true })).join('')}</div>
    <div class="order-when"><h3>${longDate(date)}</h3><p>${clock(start)} to ${clock(start + e.minutes)}, about ${duration(e.minutes)}</p></div>
    <table>${e.lines.map((l) => `<tr><td>${esc(l.label)}</td><td>${money(l.price)}</td></tr>`).join('')}
      <tr class="total"><th scope="row">Estimated total</th><td>${money(e.price)}</td></tr>
      <tr><td>Deposit due now</td><td>${money(e.deposit)}</td></tr><tr><td>Due at your appointment</td><td>${money(e.price - e.deposit)}</td></tr></table>
    <p class="hint">Minh confirms the final price at your appointment.</p>`;
  $('submit').textContent = `Pay ${money(e.deposit)} test deposit and book`;
}

function route() {
  let checkout = location.hash === '#checkout';
  if (checkout && start === null && $('done').hidden) { history.replaceState(null, '', '#book'); checkout = false; }
  const was = !$('checkout').hidden;
  document.querySelectorAll('main > section').forEach((el) => { el.hidden = (el.id === 'checkout') !== checkout; });
  if (checkout) {
    if (start !== null) drawCheckout();
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (!was) $('checkoutTitle').focus({ preventScroll: true });
  } else if (was) {
    $('done').hidden = true; $('pay').hidden = false;
    document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
  }
}

const actions = {
  hero: (v) => { hero = +v; drawHero(); },
  theme: (v) => { theme = v; drawCatalog(); },
  use: (v) => {
    design = setDesign(catalog.find((s) => s.id === v));
    selected = new Set([side * 5 + 3]);
    changed();
    $('designer').scrollIntoView();
  },
  side: (v) => { side = +v; selected = new Set([...selected].map((i) => side * 5 + (i % 5))); drawDesigner(); },
  select: (v) => { selected = new Set(v === 'all' ? [...Array(10).keys()] : [0, 1, 2, 3, 4].map((i) => side * 5 + i)); drawDesigner(); },
  several: (v, on) => { several = on; },
  mirror: () => { for (let f = 0; f < 5; f++) design.nails[(1 - side) * 5 + f] = { ...design.nails[side * 5 + f] }; changed(); },
  shape: (v) => { design.shape = v; changed(); },
  length: (v) => { design.length = v; changed(); },
  skin: (v) => { design.skin = +v; changed(); },
  removal: (v, on) => { design.removal = on; changed(); },
  reset: () => { design = { ...design, removal: false, nails: Array.from({ length: 10 }, plain) }; changed(); },
  design: (v) => edit((n) => { n.design = v; delete n.tint; if (n.a.toUpperCase() === n.b.toUpperCase()) n.b = contrast(n.a); }),
  a: (v) => edit((n) => { n.a = v; }),
  b: (v) => edit((n) => { n.b = v; }),
  tint: (v) => edit((n) => { if (v) n.tint = v; else delete n.tint; }),
  finish: (v) => edit((n) => { n.finish = v; }),
  gem: () => { const on = !design.nails[Math.min(...selected)].gem; edit((n) => { n.gem = on; }); },
  month: (v) => { month = new Date(month.getFullYear(), month.getMonth() + +v, 1); drawBooking(); },
  date: (v) => { date = v; start = null; drawBooking(); },
  slot: (v) => { start = +v; $('formError').textContent = ''; drawBooking(); },
  checkout: () => { location.hash = 'checkout'; },
  again: () => { location.hash = 'book'; },
  calfile: () => downloadCalendar(lastBooking),
};
function edit(fn) { selected.forEach((i) => fn(design.nails[i])); changed(); }

function pickNail(i) {
  side = Math.floor(i / 5);
  if (!several) selected = new Set([i]);
  else if (!selected.has(i)) selected.add(i);
  else if (selected.size > 1) selected.delete(i);
  drawDesigner();
}
document.addEventListener('click', (e) => {
  const nail = e.target.closest('#hands [data-nail]');
  if (nail) return pickNail(+nail.dataset.nail);
  const el = e.target.closest('button[data-act]');
  if (el && !working) actions[el.dataset.act](el.dataset.v);
});
document.addEventListener('keydown', (e) => {
  const nail = e.target.closest?.('#hands [data-nail]');
  if (nail && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pickNail(+nail.dataset.nail); }
});
document.addEventListener('change', (e) => {
  const el = e.target.closest('input[data-act]');
  if (el && !working) actions[el.dataset.act](el.value, el.checked);
});

let lastBooking;
function downloadCalendar(b) {
  const at = (min) => { const d = parseDate(b.date); d.setMinutes(min); const p = (n) => String(n).padStart(2, '0'); return `${dateKey(d).replaceAll('-', '')}T${p(d.getHours())}${p(d.getMinutes())}00`; };
  const text = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Nails by Minh//EN', 'BEGIN:VEVENT', `UID:${b.id}`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART:${at(b.start)}`, `DTEND:${at(b.start + b.minutes)}`, 'SUMMARY:Nails by Minh (test booking)', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([text], { type: 'text/calendar' })), download: 'nails-by-minh.ics' });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

$('form').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (working) return;
  const form = e.target, error = $('formError');
  error.textContent = '';
  const fields = [...form.elements].filter((f) => f.name && f.willValidate && f.type !== 'radio');
  fields.forEach((f) => { f.value = f.value.trim(); f.setAttribute('aria-invalid', !f.checkValidity()); });
  const bad = fields.find((f) => !f.checkValidity());
  if (bad) { error.textContent = bad.name === 'email' && bad.value ? 'Check your email address.' : `Enter your ${bad.name}.`; bad.focus(); return; }

  working = true;
  $('submit').disabled = true;
  $('submit').textContent = 'Processing the deposit…';
  const { minutes, price, deposit } = estimate(design);
  let held;
  try {
    held = await bookings.hold({ date, start, minutes, price, deposit, design: structuredClone(design), customer: Object.fromEntries(['name', 'email', 'phone', 'notes'].map((k) => [k, form.elements[k].value])) });
    const result = await payments.pay({ amountCents: Math.round(deposit * 100), currency: 'usd', bookingId: held.id, email: held.customer.email });
    if (!result.ok) throw new Error(result.message);
    lastBooking = await bookings.confirm(held.id, result.reference);
    $('done').innerHTML = `<h2>Test booking saved</h2><p><b>${longDate(date)}, ${clock(start)} to ${clock(start + minutes)}</b><br>${esc(held.customer.name)}, estimated total ${money(price)}. Deposit reference ${esc(result.reference)}.</p>
      <div class="minis">${design.nails.map((n) => nailSvg(n, design.shape, design.length, 0)).join('')}</div><p>No card was charged and Minh has not been notified, because this site is still in test mode.</p>
      <div class="row"><button type="button" class="btn" data-act="calfile">Add to calendar</button><button type="button" class="btn line" data-act="again">Make another booking</button></div>`;
    $('done').hidden = false;
    $('pay').hidden = true;
    window.scrollTo({ top: 0, behavior: 'instant' });
    $('done').focus({ preventScroll: true });
    date = start = null;
  } catch (err) {
    if (held) await bookings.cancel(held.id);
    error.textContent = err.message;
  }
  working = false;
  $('submit').disabled = false;
  busy = await bookings.listBusy();
  drawBooking();
  if (start === null) { if ($('done').hidden) location.hash = 'book'; } else drawCheckout();
});

try { catalog = await loadCatalog(); } catch (err) { console.error(err); }
try {
  const saved = JSON.parse(localStorage.getItem(SAVED));
  if (saved?.nails?.length === 10 && SHAPES[saved.shape] && config.lengths[saved.length]) {
    saved.nails = saved.nails.map((n) => (DESIGNS[n.design] || photoSwatches.has(n.design) ? n : plain()));
    design = saved;
  } else if (catalog[0]) design = setDesign(catalog[0]);
} catch { /* start fresh */ }
busy = await bookings.listBusy();
payments.mount($('payment'));
drawHero(); drawCatalog(); drawDesigner(); drawBooking();
addEventListener('hashchange', route);
route();
