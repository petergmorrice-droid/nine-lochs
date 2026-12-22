// The shared log. It lives as one file, log.json, in a private GitHub repo.
// Every phone reads and writes it through GitHub's API with a key that can
// touch that one repo and nothing else.
//
// Changes are applied on this phone straight away and queued, so logging is
// instant and still works with no signal. The queue is sent when it can be.

import { PEOPLE, isRealDate } from './challenge.js';

const API = 'https://api.github.com';
const FILE = 'log.json';
const KEYS = { access: 'lochs.access', log: 'lochs.log', queue: 'lochs.queue' };

/* ---------- this phone's memory ---------- */

export const memory = {
  get(key, fallback = null) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
  },
  set(key, value) {
    try {
      if (value == null) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(value));
    } catch { /* storage full or blocked: carry on for this visit */ }
  },
};

/* ---------- invite links ---------- */

const REPO = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})\/[A-Za-z0-9._-]{1,100}$/;
const TOKEN = /^[A-Za-z0-9_]{20,255}$/;

/** The key sits after the #, which browsers never send to any server. */
export function inviteLink({ repo, token }, base = location.href) {
  const url = new URL(base);
  url.search = '';
  url.hash = new URLSearchParams({ log: repo, key: token }).toString();
  return url.toString();
}

export function readInvite(text) {
  const hash = String(text ?? '').trim().split('#')[1];
  if (!hash) return null;
  const q = new URLSearchParams(hash);
  return checkAccess({ repo: q.get('log') ?? '', token: q.get('key') ?? '' });
}

export function checkAccess({ repo, token }) {
  const r = repo.trim().replace(/^https:\/\/github\.com\//, '').replace(/(\.git)?\/*$/, '');
  const t = token.trim();
  return REPO.test(r) && TOKEN.test(t) ? { repo: r, token: t } : null;
}

/* ---------- the log's shape ---------- */

export const emptyLog = () => ({ version: 1, rev: 0, crew: null, entries: {} });

const text = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

export function cleanCrew(c) {
  if (!c || typeof c !== 'object') return null;
  const a = text(c.a, 20);
  const b = text(c.b, 20);
  return a && b ? { a, b, boat: text(c.boat, 22) } : null;
}

/** Keeps only what the app understands, so one odd entry can't break the page. */
export function cleanLog(raw) {
  const log = emptyLog();
  if (!raw || typeof raw !== 'object') return log;
  log.rev = Number.isInteger(raw.rev) ? raw.rev : 0;
  log.crew = cleanCrew(raw.crew);
  for (const [id, e] of Object.entries(raw.entries ?? {})) {
    if (!e || !PEOPLE.includes(e.who) || !isRealDate(e.date)) continue;
    if (e.kind !== 'gym' && !(e.kind === 'row' && Number.isInteger(e.metres) && e.metres > 0)) continue;
    log.entries[id] = {
      id, who: e.who, kind: e.kind, date: e.date,
      metres: e.kind === 'row' ? e.metres : 0,
      createdAt: text(e.createdAt, 30),
      ...(e.deletedAt ? { deletedAt: text(e.deletedAt, 30) } : {}),
    };
  }
  return log;
}

const applyQueue = (log, queue) => ({
  ...log,
  crew: queue.crew ?? log.crew,
  entries: { ...log.entries, ...queue.entries },
});

/* ---------- talking to GitHub ---------- */

export class StoreError extends Error {
  constructor(kind, message) { super(message); this.kind = kind; }
}

const MESSAGES = {
  offline: 'No signal just now.',
  key: 'The key for the log has stopped working. It may have expired or been replaced.',
  missing: 'Can’t find the log. Check the repo name, and that the key is allowed to open it.',
  readonly: 'The key isn’t allowed to save to the log. On GitHub, give it “Contents: Read and write”.',
  public: 'That repo is public, so anyone could read your log. Make it private on GitHub, then try again.',
  broken: 'The log file on GitHub isn’t readable. Its History page on GitHub has every earlier version.',
  other: 'GitHub is having a wobble. Trying again shortly.',
};
const fail = (kind) => new StoreError(kind, MESSAGES[kind]);

async function call(access, path, options = {}) {
  let res;
  try {
    res = await fetch(`${API}/repos/${access.repo}${path}`, {
      ...options,
      cache: 'no-store',
      signal: AbortSignal.timeout(15_000),
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${access.token}`,
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      },
    });
  } catch {
    throw fail('offline');
  }
  if (res.status === 401) throw fail('key');
  if (res.status === 429 || (res.status === 403 && (res.headers.has('retry-after') || res.headers.get('x-ratelimit-remaining') === '0'))) throw fail('other');
  return res;
}

const decode = (b64) => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), (c) => c.charCodeAt(0)));
const encode = (str) => btoa(Array.from(new TextEncoder().encode(str), (b) => String.fromCharCode(b)).join(''));

/** Returns the log and the version stamp GitHub needs to replace it safely. */
async function fetchLog(access) {
  const res = await call(access, `/contents/${FILE}`);
  if (res.status === 404) return { log: null, sha: null };
  if (res.status === 403) throw fail('readonly');
  if (!res.ok) throw fail('other');
  const body = await res.json();
  try {
    return { log: cleanLog(JSON.parse(decode(body.content))), sha: body.sha };
  } catch {
    throw fail('broken');
  }
}

/** Checked once, when a phone first joins. */
export async function checkRepo(access) {
  const res = await call(access, '');
  if (res.status === 404 || res.status === 403) throw fail('missing');
  if (!res.ok) throw fail('other');
  if ((await res.json()).private !== true) throw fail('public');
  return fetchLog(access);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- the store the app uses ---------- */

export class Store {
  /** @param {(problem: StoreError | null) => void} onChange */
  constructor(access, onChange) {
    this.access = access;
    this.onChange = onChange;
    this.saved = cleanLog(memory.get(KEYS.log));
    this.queue = memory.get(KEYS.queue, { crew: null, entries: {} });
    this.busy = null;
    this.again = false;
  }

  static savedAccess() {
    const a = memory.get(KEYS.access);
    return a ? checkAccess(a) : null;
  }

  /** Saves how to reach the log. Returns true if this phone was already using it. */
  static remember(access) {
    const same = memory.get(KEYS.access)?.repo === access.repo;
    memory.set(KEYS.access, access);
    if (same) return true; // just a new key: keep anything still waiting to be sent
    memory.set(KEYS.log, null);
    memory.set(KEYS.queue, null);
    return false;
  }

  /** What to show: the shared log plus anything of ours still on its way. */
  get log() { return applyQueue(this.saved, this.queue); }
  get entries() { return Object.values(this.log.entries); }
  get waiting() { return Boolean(this.queue.crew) || Object.keys(this.queue.entries).length > 0; }
  isWaiting(id) { return id in this.queue.entries; }

  put(entry) {
    this.queue.entries[entry.id] = entry;
    memory.set(KEYS.queue, this.queue);
    this.onChange(null);
    return this.sync();
  }

  putCrew(crew) {
    this.queue.crew = crew;
    memory.set(KEYS.queue, this.queue);
    this.onChange(null);
    return this.sync();
  }

  /** Sends what's queued and picks up what's new. One at a time. */
  sync() {
    if (this.busy) { this.again = true; return this.busy; }
    this.busy = this.#run().finally(() => { this.busy = null; });
    return this.busy;
  }

  async #run() {
    let problem = null;
    try {
      do {
        this.again = false;
        await this.#once();
      } while (this.again || this.waiting);
    } catch (e) {
      problem = e instanceof StoreError ? e : fail('other');
    }
    this.onChange(problem);
    return problem;
  }

  async #once() {
    for (let attempt = 0; ; attempt++) {
      const { log, sha } = await fetchLog(this.access);
      if (!this.waiting) {
        this.#accept(log);
        return;
      }
      const sending = structuredClone(this.queue);
      // An empty read when we've seen a real log means the key lost access, not a fresh start.
      if (!log && this.saved.rev > 0) throw fail('missing');
      const next = applyQueue(log ?? emptyLog(), sending);
      next.rev = (log?.rev ?? 0) + 1;
      const res = await call(this.access, `/contents/${FILE}`, {
        method: 'PUT',
        body: JSON.stringify({
          message: 'Update the log',
          content: encode(`${JSON.stringify(next, null, 1)}\n`),
          ...(sha ? { sha } : {}),
        }),
      });
      if (res.ok) {
        this.saved = next;
        this.#settle(sending);
        return;
      }
      if (res.status === 403) throw fail('readonly');
      if (res.status === 404) throw fail('missing');
      // 409 or 422: the other phone saved a moment before us. Read theirs, add ours, go again.
      if (![409, 422].includes(res.status) || attempt >= 5) throw fail('other');
      await sleep(200 + Math.random() * 400 * (attempt + 1));
    }
  }

  #accept(log) {
    if (!log) {
      if (this.saved.rev > 0) throw fail('missing');
      return;
    }
    if (log.rev < this.saved.rev) return; // a slightly stale copy: keep the newer one we have
    this.saved = log;
    memory.set(KEYS.log, log);
  }

  /** Clears what was sent, keeping anything changed again while it was sending. */
  #settle(sent) {
    for (const [id, e] of Object.entries(sent.entries)) {
      if (JSON.stringify(this.queue.entries[id]) === JSON.stringify(e)) delete this.queue.entries[id];
    }
    if (JSON.stringify(this.queue.crew) === JSON.stringify(sent.crew)) this.queue.crew = null;
    memory.set(KEYS.log, this.saved);
    memory.set(KEYS.queue, this.queue);
  }
}
