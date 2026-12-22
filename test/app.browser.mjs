// End-to-end checks in a real browser: node --test test/app.browser.mjs
// Needs Playwright with Chromium available.
import { describe, test, after } from 'node:test';
import assert from 'node:assert/strict';
import { world, access } from './harness.mjs';

const text = (p, sel) => p.locator(sel).innerText();
const row = (metres, date, who = 'a') => ({ kind: 'row', metres, date, who });
const total = (p) => text(p, '#journeyTitle strong');
let port = 8200;
const worlds = [];
const make = async (o) => { const w = await world({ port: port++, ...o }); worlds.push(w); return w; };
after(() => Promise.all(worlds.map((w) => w.close())));

describe('the app', { concurrency: 4 }, () => {

test('log a row in two taps, and the other phone sees it', async () => {
  const w = await make({ entries: [row(5000, '2027-01-04')] });
  const a = await w.phone({ me: 'a', date: '2027-01-06' });
  const b = await w.phone({ me: 'b', date: '2027-01-06' });
  await a.waitForFunction(() => document.querySelector('#journeyTitle strong')?.textContent === '5');
  const before = await a.locator('.boat-spot').getAttribute('transform');
  const t0 = Date.now();
  await a.getByRole('button', { name: '2 km', exact: true }).tap();
  assert.equal(await text(a, '#logButton'), 'Log 2 km');
  await a.locator('#logButton').tap();
  assert.ok(Date.now() - t0 < 3000);
  assert.equal(await a.evaluate(() => document.querySelector('#scene').classList.contains('rowing')), true, 'the boat rows');
  await a.waitForFunction(() => document.querySelector('#lochLine').textContent === '7 km rowed, 6 km to go');
  assert.notEqual(await a.locator('.boat-spot').getAttribute('transform'), before, 'the boat moved');
  assert.equal(await text(a, '#lochLine'), '7 km rowed, 6 km to go');
  assert.equal(await total(a), '7');
  assert.equal(await a.locator('#distance').inputValue(), '', 'ready for next time');

  await b.evaluate(() => dispatchEvent(new Event('online')));
  await b.waitForFunction(() => document.querySelector('#journeyTitle strong').textContent === '7');
  assert.match(await b.locator('#toast').textContent(), /Callum rowed 2 km/);
  await b.waitForFunction(() => document.querySelector('#lochLine').textContent === '7 km rowed, 6 km to go');
  assert.deepEqual([a.errors, b.errors], [[], []]);
});

test('typing a distance, and gentle help with odd ones', async () => {
  const w = await make();
  const p = await w.phone({ date: '2027-01-06', motion: 'reduce' });
  const log = async (v) => { await p.fill('#distance', v); await p.press('#distance', 'Enter'); };
  await log('');
  assert.match(await text(p, '#logHint'), /distance in km/);
  await log('5000');
  assert.match(await text(p, '#logHint'), /Did you mean 5\?/);
  assert.equal(w.gh.puts, 0);
  await log('7,25');
  await p.waitForFunction(() => document.querySelector('#journeyTitle strong').textContent === '7.3');
  assert.match(await text(p, '#activity'), /Callum rowed[\s\S]*7\.25 km/);
});

test('gym sessions: two bonuses a week each, a third still counts for the logbook', async () => {
  const w = await make();
  const p = await w.phone({ date: '2027-01-06', motion: 'reduce' });
  for (const [n, hint] of [[1, /Adds 1 km/], [2, /Last bonus of the week/], [2, /adds 0 km/]]) {
    await p.getByLabel('Other gym session').tap();
    assert.match(await text(p, '#gymFields'), hint);
    await p.locator('#logButton').tap();
    await p.waitForFunction((x) => document.querySelector('#journeyTitle strong').textContent === String(x), n);
  }
  await p.getByLabel('Other gym session').tap();
  await p.selectOption('#logWho', 'b');
  assert.match(await text(p, '#gymFields'), /Adds 1 km/, 'Ross has his own two');
});

test('finishing a loch: a wee party, then the extra carries over', async () => {
  const w = await make({ entries: [row(11_000, '2027-01-04')] });
  const p = await w.phone({ date: '2027-01-06', motion: 'reduce' });
  await p.waitForFunction(() => document.querySelector('#journeyTitle strong')?.textContent === '11');
  await p.fill('#distance', '5');
  await p.locator('#logButton').tap();
  await p.locator('#party').waitFor();
  assert.equal(await text(p, '#partyTitle'), 'Loch Katrine, rowed!');
  assert.match(await text(p, '#partyLine'), /3 km carries over/);
  await p.getByRole('button', { name: 'On to Loch Lochy' }).tap();
  await p.waitForFunction(() => document.querySelector('#lochName').textContent === 'Loch Lochy');
  assert.equal(await text(p, '#lochLine'), '3 km rowed, 13 km to go');
  assert.match(await text(p, '#lochs li:first-child'), /Rowed 6 Jan/);
  assert.equal(await p.locator('.cargo').count(), 1, 'something came aboard');
  await p.locator('#lochs button').first().tap();
  assert.match(await text(p, '#lochCargo'), /a flask of tea/);
});

test('the final loch: Nessie, then the big finish', async () => {
  const w = await make({ entries: Array.from({ length: 47 }, (_, i) => row(5000, `2027-0${1 + Math.floor(i / 12)}-1${i % 9}`, i % 2 ? 'a' : 'b')) });
  const p = await w.phone({ date: '2027-04-28', motion: 'reduce' });
  await p.waitForFunction(() => document.querySelector('#lochName').textContent === 'Loch Ness');
  assert.equal(await p.locator('.nessie').count(), 1);
  await p.fill('#distance', '6.5');
  await p.locator('#logButton').tap();
  await p.locator('#party').waitFor();
  assert.equal(await text(p, '#partyTitle'), '240 km. You did it!');
  await p.locator('#partyNext').tap();
  await p.waitForFunction(() => /1\.5 km for the fun of it/.test(document.querySelector('#lochLine').textContent));
  assert.equal(await p.locator('#lochs li.done').count(), 9);
  assert.equal(await p.locator('.cargo').count(), 9, 'a fully loaded boat');
});

test('spotting something on the way, then finding it on the loch’s page', async () => {
  const w = await make({ entries: [row(1500, '2027-01-04')] });
  const p = await w.phone({ date: '2027-01-06' });
  await p.waitForFunction(() => document.querySelector('#journeyTitle strong')?.textContent === '1.5');
  assert.match(await text(p, '#spotLine'), /27 surprises are out there/);
  await p.fill('#distance', '2');
  await p.locator('#logButton').tap();
  await p.locator('#found').waitFor();
  assert.equal(await text(p, '#foundTitle'), 'An otter!');
  assert.equal(await p.locator('.find-spot path').count() > 3, true, 'it is in the water');
  await p.locator('#scene').tap();
  await p.waitForFunction(() => document.querySelector('#lochLine').textContent === '3.5 km rowed, 9.5 km to go');
  assert.equal(await p.locator('#found').isVisible(), false);
  assert.match(await text(p, '#spotLine'), /1 of 27/);
  assert.match(await text(p, '#activity button >> nth=0'), /Spotted: otter/);
  await p.locator('#lochs button').first().tap();
  assert.match(await text(p, '#lochFinds'), /An otter[\s\S]*Spotted 6 Jan[\s\S]*Still out there/);
  assert.doesNotMatch(await text(p, '#lochDialog'), /squirrel/i, 'no spoilers');
  await p.locator('#lochDialog .close').tap();
  await p.locator('#lochs button').last().tap();
  assert.match(await text(p, '#lochDialog'), /Three things to spot when you get here/);
  assert.deepEqual(p.errors, []);
});

test('the weather is the same on both phones, and changes with the day', async () => {
  const w = await make({ entries: [row(1500, '2027-01-04')] });
  const see = async (o) => { const p = await w.phone({ motion: 'reduce', ...o }); await p.waitForFunction(() => document.querySelector('#where').textContent); return text(p, '#where'); };
  assert.equal(await see({ me: 'a', date: '2027-01-02' }), 'Loch 1 of 9, snowing');
  assert.equal(await see({ me: 'b', date: '2027-01-02' }), 'Loch 1 of 9, snowing');
  assert.equal(await see({ date: '2027-04-21' }), 'Loch 1 of 9, midges! Row faster');
});

test('edit, delete and undo', async () => {
  const w = await make({ entries: [row(5000, '2027-01-04'), row(4000, '2027-01-05', 'b')] });
  const p = await w.phone({ date: '2027-01-06', motion: 'reduce' });
  await p.locator('#activity button').first().tap();
  assert.equal(await p.inputValue('#editKm'), '4');
  await p.fill('#editKm', '6');
  await p.getByRole('button', { name: 'Save' }).tap();
  await p.waitForFunction(() => document.querySelector('#journeyTitle strong').textContent === '11');
  await p.locator('#activity button').last().tap();
  await p.locator('#deleteButton').tap();
  await p.waitForFunction(() => document.querySelector('#journeyTitle strong').textContent === '6');
  await p.getByRole('button', { name: 'Undo' }).tap();
  await p.waitForFunction(() => document.querySelector('#journeyTitle strong').textContent === '11');
  await p.waitForFunction(() => document.querySelector('#lochLine').textContent === '11 km rowed, 2 km to go');
  await p.waitForFunction(() => !JSON.parse(localStorage.getItem('lochs.queue')) || !Object.keys(JSON.parse(localStorage.getItem('lochs.queue')).entries).length);
  assert.equal(Object.values(w.gh.json().entries).filter((e) => !e.deletedAt).length, 2);
});

test('no signal at the gym: logged now, sent later', async () => {
  const w = await make({ entries: [row(5000, '2027-01-04')] });
  const p = await w.phone({ date: '2027-01-06', motion: 'reduce' });
  await p.waitForFunction(() => document.querySelector('#journeyTitle strong')?.textContent === '5');
  w.gh.offline = true;
  await p.fill('#distance', '3');
  await p.locator('#logButton').tap();
  await p.waitForFunction(() => /safe on this phone/.test(document.querySelector('#problem').textContent));
  assert.equal(await total(p), '8');
  assert.match(await text(p, '#activity'), /Waiting for signal/);
  w.gh.offline = false;
  await p.evaluate(() => dispatchEvent(new Event('online')));
  await p.locator('#problem').waitFor({ state: 'hidden' });
  assert.equal(Object.keys(w.gh.json().entries).length, 2);
});

test('first-time setup, then a crewmate joins from the invite link', async () => {
  const w = await make({ crew: null });
  const p = await w.phone({ joined: false, date: '2026-12-22', motion: 'reduce' });
  await p.getByText('Setting it up for the first time?').tap();
  assert.match(await p.locator('#newKey').getAttribute('href'), /contents=write/);
  await p.fill('#setupRepo', access.repo);
  await p.fill('#setupKey', 'nope');
  await p.getByRole('button', { name: 'Launch the boat' }).tap();
  assert.match(await text(p, '#setupHint'), /Check both boxes/);
  await p.fill('#setupKey', access.token);
  await p.getByRole('button', { name: 'Launch the boat' }).tap();
  await p.locator('#crewDialog').waitFor();
  await p.fill('#nameA', 'Callum');
  await p.fill('#nameB', '<b>Ross</b>');
  await p.locator('#crewForm').getByRole('button', { name: 'Save' }).tap();
  await p.getByRole('button', { name: 'Send invite link' }).tap();
  await p.waitForFunction(() => /Copied/.test(document.querySelector('#shareButton').textContent));
  const link = await p.evaluate(() => navigator.clipboard.readText());
  await p.locator('#crewDialog').getByRole('button', { name: 'Close' }).tap();
  assert.equal(await text(p, '#paceTitle'), '10 days until you launch');

  const q = await w.phone({ joined: false, date: '2026-12-22', motion: 'reduce' });
  await q.goto('about:blank');
  await q.goto(link);
  await q.locator('#meDialog').waitFor();
  assert.equal(new URL(q.url()).hash, '', 'the key does not stay in the address bar');
  await q.getByRole('button', { name: '<b>Ross</b>' }).tap();
  await q.getByRole('button', { name: '5 km', exact: true }).tap();
  await q.locator('#logButton').tap();
  await q.waitForFunction(() => document.querySelector('#journeyTitle strong').textContent === '5');
  assert.match(await text(q, '#activity'), /<b>Ross<\/b> rowed/, 'names are shown as text');
  assert.deepEqual([p.errors, q.errors], [[], []]);
});

test('a key that can’t save is caught before anyone is invited', async () => {
  const w = await make({ crew: null, readonly: true });
  const p = await w.phone({ me: null, date: '2026-12-22', motion: 'reduce' });
  await p.locator('#crewDialog').waitFor();
  await p.fill('#nameA', 'Callum');
  await p.fill('#nameB', 'Ross');
  const save = p.locator('#crewForm').getByRole('button', { name: 'Save' });
  await save.tap();
  await p.waitForFunction(() => /Read and write/.test(document.querySelector('#crewHint').textContent));
  assert.equal(await p.locator('#shareButton').isVisible(), false);
  w.gh.readonly = false;
  await save.tap();
  await p.locator('#shareButton').waitFor();
  assert.equal(w.gh.json().crew.b, 'Ross');
});

test('opens with no signal at all once it has been opened before', async () => {
  const w = await make({ entries: [row(5000, '2027-01-04')] });
  const p = await w.phone({ date: '2027-01-06', motion: 'reduce', workers: 'allow' });
  await p.waitForFunction(() => document.querySelector('#journeyTitle strong')?.textContent === '5');
  await p.evaluate(() => navigator.serviceWorker.ready);
  await p.waitForFunction(() => navigator.serviceWorker.controller);
  await p.context().setOffline(true);
  await p.reload();
  await p.waitForFunction(() => document.querySelector('#journeyTitle strong')?.textContent === '5');
  assert.equal(await text(p, '#lochName'), 'Loch Katrine');
});

test('practice rows vanish on 1 January', async () => {
  const w = await make({ entries: [row(9000, '2026-12-28')] });
  const eve = await w.phone({ date: '2026-12-31', motion: 'reduce' });
  await eve.waitForFunction(() => document.querySelector('#journeyTitle strong')?.textContent === '9');
  const day = await w.phone({ date: '2027-01-01', motion: 'reduce', shown: { phase: 'before', total: 9000, ids: ['seed-0'] } });
  await day.waitForFunction(() => document.querySelector('#journeyTitle strong')?.textContent === '0');
  assert.equal(await text(day, '#lochLine'), '13 km to the far shore');
  assert.equal(await text(day, '#paceTitle'), 'On track for January');
});

test('a dead key says so and offers a way back in', async () => {
  const w = await make({ entries: [row(5000, '2027-01-04')] });
  const p = await w.phone({ date: '2027-01-06', motion: 'reduce' });
  await p.waitForFunction(() => document.querySelector('#journeyTitle strong')?.textContent === '5');
  w.gh.token = 'replaced';
  await p.evaluate(() => dispatchEvent(new Event('online')));
  await p.getByRole('button', { name: 'Use a new invite link' }).tap();
  await p.locator('#invite').waitFor();
});

test('fits small phones, with thumb-sized buttons and no sideways scroll', async () => {
  const w = await make({ entries: [row(5000, '2027-01-04'), { kind: 'gym', date: '2027-01-05', who: 'b' }] });
  for (const viewport of [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 844, height: 390 }, { width: 1280, height: 800 }]) {
    const p = await w.phone({ date: '2027-01-06', motion: 'reduce', viewport });
    await p.locator('#activity button').first().waitFor();
    const { over, small } = await p.evaluate(() => ({
      over: document.documentElement.scrollWidth - innerWidth,
      small: [...document.querySelectorAll('#app button, #app select, #app input:not([type=radio])')].filter((e) => e.offsetParent).map((e) => [e.id || e.className || e.textContent, e.getBoundingClientRect()]).filter(([, r]) => r.height < 42).map(([n]) => n),
    }));
    assert.ok(over <= 0, `${viewport.width}: ${over}px too wide`);
    assert.deepEqual(small, []);
  }
});

});
