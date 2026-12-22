// Dates are YYYY-MM-DD strings and times are minutes after midnight, both in salon time.
import { config } from './config.js';

const pad = (n) => String(n).padStart(2, '0');
export const dateKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseDate = (key) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d); };
const toMinutes = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
export const clock = (min) => `${Math.floor(min / 60) % 12 || 12}:${pad(min % 60)} ${min % 1440 < 720 ? 'am' : 'pm'}`;
export const longDate = (key) => parseDate(key).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
export const overlaps = (a, b) => a.date === b.date && a.start < b.start + b.minutes && b.start < a.start + a.minutes;

export function openSlots(date, minutes, busy, now = new Date(), cfg = config) {
  const day = parseDate(date);
  const hours = cfg.hours[day.getDay()];
  if (!hours || cfg.closedDates.includes(date)) return [];
  const last = new Date(now.getFullYear(), now.getMonth(), now.getDate() + cfg.bookAheadDays);
  if (day > last) return [];
  const earliest = now.getTime() + cfg.noticeHours * 3600e3;
  const [open, close] = hours.map(toMinutes);
  const slots = [];
  for (let start = open; start + minutes <= close; start += cfg.slotEvery) {
    const at = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, start).getTime();
    if (at < earliest) continue;
    if (busy.some((b) => overlaps(b, { date, start, minutes }))) continue;
    slots.push(start);
  }
  return slots;
}
