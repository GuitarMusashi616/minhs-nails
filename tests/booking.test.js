import test from 'node:test';
import assert from 'node:assert/strict';
import { openSlots, clock } from '../js/schedule.js';
import { estimate } from '../js/pricing.js';
import { config } from '../js/config.js';

const cfg = { ...config, hours: { 0: null, 1: null, 2: ['10:00', '18:00'], 3: null, 4: null, 5: null, 6: null }, closedDates: ['2027-01-12'], slotEvery: 30, noticeHours: 24, bookAheadDays: 60 };
const now = new Date(2027, 0, 1, 12);
const nails = (n) => Array.from({ length: 10 }, () => ({ design: 'solid', finish: 'gloss', ...n }));

test('appointments must finish before closing', () => {
  const slots = openSlots('2027-01-05', 120, [], now, cfg);
  assert.equal(slots[0], 600);
  assert.equal(slots.at(-1), 960);
});
test('busy times block anything overlapping, but not back to back', () => {
  const slots = openSlots('2027-01-05', 60, [{ date: '2027-01-05', start: 720, minutes: 60 }], now, cfg);
  assert.ok(slots.includes(660) && slots.includes(780));
  assert.ok(!slots.includes(690) && !slots.includes(720) && !slots.includes(750));
});
test('closed days, holidays, past days and far-off days have no slots', () => {
  for (const d of ['2027-01-06', '2027-01-12', '2026-12-29', '2027-06-01']) assert.deepEqual(openSlots(d, 60, [], now, cfg), []);
});
test('notice period hides times that are too soon', () => {
  assert.equal(openSlots('2027-01-05', 60, [], new Date(2027, 0, 4, 13), cfg)[0], 780);
});
test('estimate adds length, art, finish, gems and removal', () => {
  const plain = estimate({ shape: 'round', length: 'short', nails: nails() });
  assert.deepEqual([plain.price, plain.minutes], [45, 60]);
  const full = estimate({ shape: 'round', length: 'long', removal: true, nails: nails({ design: 'french', finish: 'chrome', gem: true }) });
  assert.equal(full.price, 45 + 20 + 20 + 20 + 20 + 15);
  assert.equal(full.minutes, 180); // 170 rounded up to a quarter hour
});
test('clock', () => { assert.equal(clock(720), '12:00 pm'); assert.equal(clock(570), '9:30 am'); });
