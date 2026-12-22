import test from 'node:test';
import assert from 'node:assert/strict';
import { FakeGitHub } from './fake-github.mjs';

const phones = [];
globalThis.localStorage = { getItem: (k) => phones.at(-1)?.get(k) ?? null, setItem: (k, v) => phones.at(-1)?.set(k, v), removeItem: (k) => phones.at(-1)?.delete(k) };
const { Store, checkRepo, readInvite, inviteLink, cleanLog, checkAccess } = await import('../docs/js/store.js');

const access = { repo: 'someone/rowing-log', token: 'github_pat_' + 'x'.repeat(40) };
const entry = (id, over = {}) => ({ id, who: 'a', kind: 'row', metres: 5000, date: '2027-01-02', createdAt: '2027-01-02T08:00:00Z', ...over });

function phone() { phones.push(new Map()); return new Store(access, () => {}); }
function setup(over) { const gh = new FakeGitHub({ token: access.token, repo: access.repo, ...over }); globalThis.fetch = (u, o) => gh.fetch(u, o); return gh; }

test('two phones share one log', async () => {
  const gh = setup();
  const one = phone(); const two = phone();
  await one.putCrew({ a: 'Ailsa', b: 'Bràn', boat: 'Wee Yin' });
  await one.put(entry('one'));
  await two.sync();
  assert.deepEqual(two.log.crew, { a: 'Ailsa', b: 'Bràn', boat: 'Wee Yin' }, 'accents survive');
  assert.equal(two.entries.length, 1);
  assert.equal(gh.json().rev, 2);
});

test('logging at the same moment loses nothing', async () => {
  const gh = setup();
  const one = phone(); const two = phone();
  await Promise.all([one.put(entry('one')), two.put(entry('two', { who: 'b' })), one.put(entry('three'))]);
  assert.deepEqual(Object.keys(gh.json().entries).sort(), ['one', 'three', 'two']);
  assert.equal(one.waiting || two.waiting, false);
  assert.ok(gh.conflicts > 0, 'the clash really happened');
});

test('no signal: shown now, sent later', async () => {
  const gh = setup();
  const one = phone();
  gh.offline = true;
  const problem = await one.put(entry('one'));
  assert.equal(problem.kind, 'offline');
  assert.equal(one.entries.length, 1);
  assert.equal(one.isWaiting('one'), true);
  const reopened = new Store(access, () => {});
  assert.equal(reopened.entries.length, 1, 'survives closing the app');
  gh.offline = false;
  assert.equal(await reopened.sync(), null);
  assert.equal(reopened.waiting, false);
  assert.equal(gh.json().entries.one.metres, 5000);
});

test('edit, delete and undo reach the other phone', async () => {
  setup();
  const one = phone(); const two = phone();
  await one.put(entry('one'));
  await two.put(entry('one', { metres: 7000 }));
  await one.sync();
  assert.equal(one.entries[0].metres, 7000);
  await one.put(entry('one', { metres: 7000, deletedAt: '2027-01-03T00:00:00Z' }));
  await two.sync();
  assert.ok(two.entries[0].deletedAt);
  await two.put(entry('one', { metres: 7000 }));
  await one.sync();
  assert.equal(one.entries[0].deletedAt, undefined);
});

test('a stale read never rolls the log back', async () => {
  const gh = setup();
  const one = phone();
  await one.put(entry('one'));
  const old = gh.snapshot();
  await one.put(entry('two'));
  gh.serveStale(old);
  await one.sync();
  assert.equal(one.entries.length, 2);
});

test('plain messages when the key or repo is wrong', async () => {
  const kind = async (over, a = access) => { setup(over); try { await checkRepo(a); return null; } catch (e) { return e.kind; } };
  assert.equal(await kind({}), null);
  assert.equal(await kind({ token: 'something_else_entirely' }), 'key');
  assert.equal(await kind({ isPrivate: false }), 'public');
  assert.equal(await kind({}, { ...access, repo: 'someone/other' }), 'missing');
  setup({ readonly: true });
  assert.equal((await phone().put(entry('one'))).kind, 'readonly');
});

test('losing access never overwrites the log with a blank one', async () => {
  const gh = setup();
  const one = phone();
  await one.put(entry('one'));
  gh.repo = 'someone/moved';
  assert.equal((await one.put(entry('two'))).kind, 'missing');
  assert.equal(one.entries.length, 2);
  assert.equal(gh.puts, 1);
});

test('a replacement key keeps what was waiting to be sent', async () => {
  const gh = setup();
  const one = phone();
  Store.remember(access);
  gh.token = 'github_pat_' + 'y'.repeat(40);
  assert.equal((await one.put(entry('one'))).kind, 'key');
  const renewed = { ...access, token: gh.token };
  assert.equal(Store.remember(renewed), true);
  assert.equal(await new Store(renewed, () => {}).sync(), null);
  assert.equal(gh.json().entries.one.metres, 5000);
  assert.equal(Store.remember({ ...access, repo: 'someone/else' }), false);
});

test('invite links carry the key after the #', () => {
  const link = inviteLink(access, 'https://someone.github.io/Rowing/?x=1#old');
  const url = new URL(link);
  assert.equal(url.pathname + url.search, '/Rowing/');
  assert.deepEqual(readInvite(link), access);
  assert.equal(readInvite('https://someone.github.io/Rowing/'), null);
  assert.equal(checkAccess({ repo: 'https://github.com/someone/rowing-log/', token: access.token }).repo, 'someone/rowing-log');
  assert.equal(checkAccess({ repo: '../evil', token: access.token }), null);
});

test('odd data is ignored, not shown', () => {
  const log = cleanLog({ rev: 3, crew: { a: 1 }, entries: { x: null, y: { who: 'z' }, z: { who: 'a', kind: 'row', metres: '5', date: '2027-01-01' }, ok: entry('ok') } });
  assert.deepEqual(Object.keys(log.entries), ['ok']);
  assert.equal(log.crew, null);
});
