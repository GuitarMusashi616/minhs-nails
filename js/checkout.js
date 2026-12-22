// Checkout steps shared by every site.
import { esc, nailSvg } from './nails.js';
import { duration, estimate, money } from './pricing.js';
import { clock, dateKey, longDate, parseDate } from './schedule.js';
import * as bookings from './services/bookings.js';
import { payments } from './services/payments.js';

export const orderHtml = (design, date, start, art) => {
  const e = estimate(design);
  return `${art}
    <div class="order-when"><h3>${longDate(date)}</h3><p>${clock(start)} to ${clock(start + e.minutes)}, about ${duration(e.minutes)}</p></div>
    <table>${e.lines.map((l) => `<tr><td>${esc(l.label)}</td><td>${money(l.price)}</td></tr>`).join('')}
      <tr class="total"><th scope="row">Estimated total</th><td>${money(e.price)}</td></tr>
      <tr><td>Deposit due now</td><td>${money(e.deposit)}</td></tr><tr><td>Due at your appointment</td><td>${money(e.price - e.deposit)}</td></tr></table>
    <p class="hint">Minh confirms the final price at your appointment.</p>`;
};
export const payLabel = (design) => `Pay ${money(estimate(design).deposit)} test deposit and book`;

/** Marks bad fields, focuses the first one and returns what to fix, or '' when the form is fine. */
export function checkForm(form) {
  const fields = [...form.elements].filter((f) => f.name && f.willValidate && f.type !== 'radio');
  fields.forEach((f) => { if (f.type !== 'checkbox') f.value = f.value.trim(); f.setAttribute('aria-invalid', !f.checkValidity()); });
  const bad = fields.find((f) => !f.checkValidity());
  if (!bad) return '';
  bad.focus();
  if (bad.name === 'agree') return 'Please read and agree to the policies.';
  if (bad.name === 'child') return 'Enter the child’s first name.';
  return bad.name === 'email' && bad.value ? 'Check your email address.' : `Enter your ${bad.name}.`;
}

/** Holds the time, takes the deposit and confirms. Throws with a message for the customer. */
export async function placeBooking({ form, site, date, start, design }) {
  const { minutes, price, deposit } = estimate(design);
  const customer = Object.fromEntries(['name', 'child', 'email', 'phone', 'notes'].filter((k) => form.elements[k]).map((k) => [k, form.elements[k].value]));
  const held = await bookings.hold({ site, date, start, minutes, price, deposit, design: structuredClone(design), customer, policiesAcceptedAt: new Date().toISOString() });
  try {
    const result = await payments.pay({ amountCents: Math.round(deposit * 100), currency: 'usd', bookingId: held.id, email: customer.email });
    if (!result.ok) throw new Error(result.message);
    return await bookings.confirm(held.id, result.reference);
  } catch (err) {
    await bookings.cancel(held.id);
    throw err;
  }
}

export const doneHtml = (b) => `<h2>Test booking saved</h2><p><b>${longDate(b.date)}, ${clock(b.start)} to ${clock(b.start + b.minutes)}</b><br>${esc(b.customer.child || b.customer.name)}, estimated total ${money(b.price)}. Deposit reference ${esc(b.payment)}.</p>
  <div class="minis">${b.design.nails.map((n) => nailSvg(n, b.design.shape, b.design.length, 0)).join('')}</div><p>No card was charged and Minh has not been notified, because this site is still in test mode.</p>
  <div class="row"><button type="button" class="btn" data-act="calfile">Add to calendar</button><button type="button" class="btn line" data-act="again">Make another booking</button></div>`;

export function downloadCalendar(b) {
  const at = (min) => { const d = parseDate(b.date); d.setMinutes(min); const p = (n) => String(n).padStart(2, '0'); return `${dateKey(d).replaceAll('-', '')}T${p(d.getHours())}${p(d.getMinutes())}00`; };
  const text = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Nails by Minh//EN', 'BEGIN:VEVENT', `UID:${b.id}`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART:${at(b.start)}`, `DTEND:${at(b.start + b.minutes)}`, 'SUMMARY:Nails by Minh (test booking)', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([text], { type: 'text/calendar' })), download: 'nails-by-minh.ics' });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
