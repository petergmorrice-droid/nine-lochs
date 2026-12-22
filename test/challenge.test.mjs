import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LOCHS, MONTHS, TOTAL_METRES, tally, positionAt, paceOn, bonusesLeft, parseKm, km,
  weekStart, londonToday, problemWith, isRealDate, lochStart,
} from '../docs/js/challenge.js';

let n = 0;
const row = (metres, date, who = 'a') => ({ id: `row-${++n}`, kind: 'row', metres, date, who, createdAt: String(n).padStart(6, '0') });
const gym = (date, who = 'a') => ({ id: `gym-${++n}`, kind: 'gym', metres: 0, date, who, createdAt: String(n).padStart(6, '0') });

test('nine lochs, 240 km, split across four months', () => {
  assert.equal(LOCHS.length, 9);
  assert.equal(TOTAL_METRES, 240_000);
  assert.deepEqual(MONTHS.map((m) => m.metres), [48_000, 50_000, 64_000, 78_000]);
});

test('both people add to one total', () => {
  const t = tally([row(5000, '2027-01-02', 'a'), row(2500, '2027-01-02', 'b')], '2027-01-03');
  assert.equal(t.total, 7500);
});

test('extra distance carries into the next loch', () => {
  const p = positionAt(15_000);
  assert.equal(p.loch.id, 'lochy');
  assert.equal(p.into, 2000);
  assert.equal(positionAt(13_000).loch.id, 'lochy');
  assert.equal(positionAt(12_999).loch.id, 'katrine');
  assert.equal(lochStart(3), 48_000);
});

test('one enormous catch-up can cross several lochs', () => {
  const p = positionAt(13_000 + 16_000 + 19_000 + 1);
  assert.equal(p.loch.id, 'tay');
  assert.equal(p.into, 1);
});

test('finishing Ness is the end, with any extra noted', () => {
  assert.deepEqual([positionAt(240_000).finished, positionAt(240_000).extra], [true, 0]);
  assert.deepEqual([positionAt(246_000).finished, positionAt(246_000).extra], [true, 6000]);
  assert.equal(positionAt(239_999).finished, false);
});

test('gym bonus: 1 km each, two per person per week', () => {
  // Mon 4 to Sun 10 January 2027
  const e = [gym('2027-01-04'), gym('2027-01-06'), gym('2027-01-10'), gym('2027-01-05', 'b'), gym('2027-01-11')];
  const t = tally(e, '2027-01-12');
  assert.equal(t.total, 4000);
  assert.equal(t.worth.get(e[2].id), 0, 'third in the week is worth nothing');
  assert.equal(t.worth.get(e[3].id), 1000, 'the other person has their own two');
  assert.equal(t.worth.get(e[4].id), 1000, 'Monday starts afresh');
  assert.equal(bonusesLeft(e, 'a', '2027-01-08', '2027-01-12'), 0);
  assert.equal(bonusesLeft(e, 'b', '2027-01-08', '2027-01-12'), 1);
});

test('deleting a bonus session frees its place', () => {
  const e = [gym('2027-01-04'), gym('2027-01-06'), gym('2027-01-07')];
  e[0].deletedAt = 'x';
  const t = tally(e, '2027-01-12');
  assert.equal(t.total, 2000);
  assert.equal(t.worth.get(e[2].id), 1000);
});

test('weeks run Monday to Sunday', () => {
  assert.equal(weekStart('2027-01-03'), '2026-12-28');
  assert.equal(weekStart('2027-01-04'), '2027-01-04');
});

test('practice counts until 1 January, then drops out', () => {
  const e = [row(9000, '2026-12-28'), gym('2026-12-28'), gym('2026-12-29'), row(4000, '2027-01-01'), gym('2027-01-02')];
  assert.equal(tally(e, '2026-12-31').total, 11_000);
  assert.equal(tally(e, '2027-01-02').total, 5000, 'practice bonuses do not use up the real ones either');
});

test('remembers which day each loch was finished', () => {
  const t = tally([row(10_000, '2027-01-02'), row(5000, '2027-01-05'), row(20_000, '2027-01-03')], '2027-01-06');
  assert.deepEqual(t.lochDoneOn, ['2027-01-03', '2027-01-03']);
});

test('pace: level on day one, behind and ahead mid-month, done at target', () => {
  assert.equal(paceOn(0, '2027-01-01').status, 'level');
  const mid = paceOn(10_000, '2027-01-17');
  assert.equal(mid.status, 'behind');
  assert.equal(mid.monthExpected, 24_774);
  assert.equal(paceOn(24_000, '2027-01-17').status, 'level');
  assert.equal(paceOn(30_000, '2027-01-17').status, 'ahead');
  assert.equal(paceOn(48_000, '2027-01-17').status, 'done');
  assert.equal(paceOn(47_000, '2027-02-01').status, 'level');
  assert.equal(paceOn(60_000, '2027-02-10').monthRowed, 12_000);
  assert.equal(paceOn(230_000, '2027-04-30').daysLeft, 1);
  assert.equal(paceOn(0, '2026-12-22').daysToStart, 10);
  assert.equal(paceOn(240_000, '2027-05-01').reached, true);
});

test('reads distances the way people type them', () => {
  assert.equal(parseKm('5'), 5000);
  assert.equal(parseKm(' 7.25 '), 7250);
  assert.equal(parseKm('7,5'), 7500);
  assert.equal(parseKm('.5'), 500);
  assert.equal(parseKm('5km'), 5000);
  for (const bad of ['', 'abc', '-3', '1.2.3', '1e3', null]) assert.equal(parseKm(bad), null);
  assert.equal(km(5000), '5');
  assert.equal(km(5250), '5.25');
  assert.equal(km(0), '0');
});

test('refuses entries that make no sense', () => {
  const ok = { who: 'a', kind: 'row', metres: 5000, date: '2027-01-05' };
  assert.equal(problemWith(ok, '2027-01-05'), null);
  assert.equal(problemWith({ ...ok, kind: 'gym', metres: 0 }, '2027-01-05'), null);
  assert.equal(problemWith({ ...ok, date: '2027-04-30' }, '2027-05-03'), null, 'late logging is fine');
  for (const bad of [{ who: 'c' }, { kind: 'swim' }, { metres: 0 }, { metres: 5000.5 }, { metres: 5_000_000 },
    { date: '2027-01-06' }, { date: '2026-12-31' }, { date: '2027-02-30' }]) {
    assert.ok(problemWith({ ...ok, ...bad }, '2027-01-05'), JSON.stringify(bad));
  }
  assert.equal(isRealDate('2027-02-29'), false);
});

test('today is the date in Scotland', () => {
  assert.equal(londonToday(new Date('2027-03-31T23:30:00Z')), '2027-04-01'); // BST
  assert.equal(londonToday(new Date('2026-12-31T23:59:00Z')), '2026-12-31');
});
