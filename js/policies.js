// The policies shown on every site. Numbers come from js/config.js so they always match the booking rules.
import { config } from './config.js';
import { esc } from './nails.js';

const hours = (n) => `${n} hour${n === 1 ? '' : 's'}`;

export function policies(cfg = config) {
  const { cancelHours, lateMinutes } = cfg.policies;
  const deposit = `${Math.round(cfg.depositRate * 100)}%`;
  return [
    { title: 'Booking', points: [
      `Book at least ${hours(cfg.noticeHours)} and up to ${cfg.bookAheadDays} days ahead.`,
      'Your time is reserved once the deposit is paid.',
      `If you are more than ${lateMinutes} minutes late, Minh may need to simplify your design or move your appointment.`,
      'Anyone under 18 needs a parent or guardian to book and to stay for the visit.',
    ] },
    { title: 'Cancellation', points: [
      `Cancel or move your appointment at least ${hours(cancelHours)} before it starts and your deposit is refunded or moved to the new date.`,
      `With less than ${hours(cancelHours)} of notice, or if you miss the visit, the deposit is not refunded.`,
      'If Minh has to cancel, you get your full deposit back.',
      ...(cfg.contact ? [`To cancel or change a booking, contact Minh at ${cfg.contact}.`] : []),
    ] },
    { title: 'Payment', points: [
      `A ${deposit} deposit is due when you book. It counts toward your total.`,
      'The rest is due at your appointment.',
      'The total at checkout is an estimate. Minh confirms the final price with you before starting.',
    ] },
  ];
}

export function mountPolicies() {
  const html = policies().map((p) => `<div><h3>${p.title}</h3><ul>${p.points.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>`).join('');
  document.querySelectorAll('[data-policies]').forEach((el) => { el.innerHTML = html; });
}
