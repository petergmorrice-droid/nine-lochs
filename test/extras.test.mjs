import test from 'node:test';
import assert from 'node:assert/strict';
import { LOCHS, addDays, tally } from '../docs/js/challenge.js';
import { FINDS, PRACTICE_FINDS, CARGO, nextFind, spotted } from '../docs/js/finds.js';
import { WEATHER, weatherOn } from '../docs/js/weather.js';

const row = (id, metres, date) => ({ id, who: 'a', kind: 'row', metres, date, createdAt: id });
const seen = (entries, today) => spotted(tally(entries, today), today);

test('three finds on every loch, in order, all before the far shore', () => {
  assert.equal(FINDS.length, 27);
  assert.equal(new Set(FINDS.map((f) => f.id)).size, 27);
  LOCHS.forEach((loch, i) => {
    const here = FINDS.filter((f) => f.loch === i);
    assert.equal(here.length, 3);
    for (const f of here) assert.ok(f.at > 0 && f.at < loch.metres, f.id);
  });
  FINDS.reduce((a, b) => { assert.ok(b.metres > a.metres, b.id); return b; });
  assert.equal(CARGO.length, 9);
});

test('finds belong to the row that reached them, and move if it is edited', () => {
  const log = [row('1', 2000, '2027-01-02'), row('2', 1000, '2027-01-03'), row('3', 5000, '2027-01-04')];
  assert.deepEqual([...seen(log, '2027-01-05')], [
    ['otter', { date: '2027-01-03', entry: '2' }], ['lady', { date: '2027-01-04', entry: '3' }]]);
  log[0].metres = 2500;
  assert.equal(seen(log, '2027-01-05').get('otter').entry, '1');
  assert.equal(seen([log[1]], '2027-01-05').size, 0);
});

test('the boat stops once at each find', () => {
  const day = '2027-01-05';
  assert.equal(nextFind(day, 0, 2399), null);
  assert.equal(nextFind(day, 0, 2400).id, 'otter');
  assert.equal(nextFind(day, 2400, 13_000).id, 'lady');
  assert.equal(nextFind(day, 10_900, 13_000), null);
});

test('practice only ever finds the rubber duck', () => {
  assert.deepEqual([...seen([row('1', 60_000, '2026-12-28')], '2026-12-29').keys()], ['duck']);
  assert.equal(PRACTICE_FINDS.length, 1);
  assert.equal(seen([row('1', 60_000, '2026-12-28')], '2027-01-01').size, 0);
});

test('weather: varied, never stuck, and midges just the once', () => {
  const count = {};
  let run = 0; let last;
  for (let d = '2027-01-01'; d <= '2027-04-30'; d = addDays(d, 1)) {
    const w = weatherOn(d);
    assert.ok(WEATHER[w], w);
    count[w] = (count[w] ?? 0) + 1;
    run = w === last ? run + 1 : 1;
    assert.ok(run <= 2, `${w} for ${run} days at ${d}`);
    last = w;
  }
  assert.equal(count.midges, 1);
  for (const w of ['bright', 'dreich', 'showers', 'snow', 'mist', 'gale']) assert.ok(count[w] >= 10, `${w}: ${count[w]}`);
  assert.equal(weatherOn('2027-04-30', 'ness'), 'lights');
  assert.equal(weatherOn('2027-02-11'), weatherOn('2027-02-11'));
});
