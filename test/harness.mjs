// Opens the real app in a real browser as one or more phones, all sharing a
// stand-in for GitHub. Dates are fixed so tests don't depend on when they run.
import { createRequire } from 'node:module';
import { serve } from '../scripts/dev.mjs';
import { FakeGitHub } from './fake-github.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
export const access = { repo: 'someone/rowing-log', token: `github_pat_${'x'.repeat(40)}` };

export async function world({ entries = [], crew = { a: 'Callum', b: 'Ross', boat: 'The Night Feed' }, port = 8123, ...github } = {}) {
  const log = { version: 1, rev: 1, crew, entries: Object.fromEntries(entries.map((e, i) => {
    const id = `seed-${i}`;
    return [id, { id, metres: 0, createdAt: `${e.date}T07:00:00.${String(i).padStart(3, '0')}Z`, ...e }];
  })) };
  const gh = new FakeGitHub({ ...access, content: crew ? JSON.stringify(log) : null, ...github });
  const server = await serve(port);
  const browser = await chromium.launch();
  const base = `http://localhost:${port}/`;

  async function phone({ me = 'a', date = '2027-01-20', viewport = { width: 390, height: 844 }, joined = true, motion = 'no-preference', scale = 1, shown = null, workers = 'block' } = {}) {
    const context = await browser.newContext({ viewport, deviceScaleFactor: scale, hasTouch: true, reducedMotion: motion, serviceWorkers: workers, locale: 'en-GB', timezoneId: 'Europe/London', permissions: ['clipboard-read', 'clipboard-write'] });
    const page = await context.newPage();
    page.errors = [];
    page.on('pageerror', (e) => page.errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error' && !/ERR_INTERNET|ERR_FAILED|status of (401|404|403|409|422)/.test(m.text())) page.errors.push(m.text()); });
    await page.clock.setFixedTime(new Date(`${date}T12:00:00Z`));
    await page.route('https://api.github.com/**', async (route) => {
      const r = route.request();
      if (gh.offline || page.noSignal) return route.abort('internetdisconnected');
      const [status, body] = gh.handle(r.method(), r.url(), r.headers().authorization, r.postData());
      return route.fulfill({ status, json: body, headers: { 'access-control-allow-origin': '*' } });
    });
    if (joined) {
      await page.addInitScript(([a, m, s]) => {
        if (localStorage.getItem('lochs.access')) return;
        localStorage.setItem('lochs.access', JSON.stringify(a));
        if (m) localStorage.setItem('lochs.me', JSON.stringify(m));
        if (s) localStorage.setItem('lochs.shown', JSON.stringify(s));
      }, [access, me, shown]);
    }
    await page.goto(base);
    await page.evaluate(() => document.fonts.ready);
    return page;
  }
  return { gh, base, phone, close: async () => { await browser.close(); server.close(); } };
}
