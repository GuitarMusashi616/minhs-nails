// Booking storage. This version keeps bookings in the visitor's own browser, so it is for
// testing only: Minh is not notified and other visitors cannot see which times are taken.
// To go live, reimplement these functions against a real backend and keep the signatures.
import { openSlots, overlaps } from '../schedule.js';

const KEY = 'nbm.bookings';
const HOLD_MS = 10 * 60e3;
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
const write = (list) => localStorage.setItem(KEY, JSON.stringify(list));
const active = () => read().filter((b) => b.status === 'confirmed' || b.holdUntil > Date.now());

/** Times already taken: [{ date, start, minutes }] */
export async function listBusy() { return active(); }
export async function listBookings() { return active().filter((b) => b.status === 'confirmed'); }

/** Reserves the time while the deposit is paid. Throws if someone else has it. */
export async function hold(details) {
  const list = active();
  if (list.some((b) => overlaps(b, details)) || !openSlots(details.date, details.minutes, list).includes(details.start)) {
    throw new Error('That time was just taken. Please pick another.');
  }
  const booking = { ...details, id: crypto.randomUUID(), status: 'held', holdUntil: Date.now() + HOLD_MS };
  write([...list, booking]);
  return booking;
}
export async function confirm(id, payment) {
  const list = read();
  const booking = list.find((b) => b.id === id);
  if (!booking) throw new Error('This hold expired. Please pick a time again.');
  Object.assign(booking, { status: 'confirmed', payment });
  write(list);
  return booking;
}
export async function cancel(id) { write(read().filter((b) => b.id !== id)); }
