import test from 'node:test';
import assert from 'node:assert/strict';
import { openSlots, clock } from '../js/schedule.js';
import { estimate } from '../js/pricing.js';
import { config } from '../js/config.js';
import { policies } from '../js/policies.js';
import { atelierSets, kidsDesigns, kidsSets, sites } from '../js/collections.js';
import { DESIGNS, SHAPES } from '../js/nails.js';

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
test('kids sets use the kids base price', () => {
  const kids = estimate({ service: 'kids', shape: 'round', length: 'short', nails: nails() });
  assert.deepEqual([kids.price, kids.minutes], [config.kidsBase.price, config.kidsBase.minutes]);
});
test('policies follow the booking rules', () => {
  const text = JSON.stringify(policies({ ...config, depositRate: 0.3, noticeHours: 48, policies: { cancelHours: 36, lateMinutes: 10 }, contact: 'minh@example.com' }));
  for (const part of ['30% deposit', 'at least 48 hours', '36 hours', '10 minutes', 'minh@example.com']) assert.ok(text.includes(part), part);
});
test('site collections only use designs, shapes and lengths that exist', () => {
  for (const s of [...atelierSets, ...kidsSets]) {
    assert.equal(s.nails.length, 5, s.name);
    assert.ok(SHAPES[s.shape] && config.lengths[s.length], s.name);
    for (const n of s.nails) assert.ok(DESIGNS[n.design] && config.finishes[n.finish] && /^#[0-9A-F]{6}$/i.test(n.a + '') && /^#[0-9A-F]{6}$/i.test(n.b), s.name);
  }
  for (const d of [...kidsDesigns, ...sites.atelier.designs]) assert.ok(DESIGNS[d], d);
});
