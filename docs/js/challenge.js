// The rules of the challenge. Pure functions, shared by the page and the server.
// Distances are whole metres and dates are 'YYYY-MM-DD' strings, so there are
// no rounding or time zone surprises.

export const START = '2027-01-01';
export const END = '2027-04-30';
export const BONUS_METRES = 1000;
export const BONUSES_PER_WEEK = 2;
export const MAX_ROW_METRES = 60_000;
export const MIN_ROW_METRES = 100;
export const PEOPLE = ['a', 'b'];

export const LOCHS = [
  { id: 'katrine', name: 'Loch Katrine', metres: 13_000, month: '2027-01' },
  { id: 'lochy', name: 'Loch Lochy', metres: 16_000, month: '2027-01' },
  { id: 'morar', name: 'Loch Morar', metres: 19_000, month: '2027-01' },
  { id: 'tay', name: 'Loch Tay', metres: 23_000, month: '2027-02' },
  { id: 'shin', name: 'Loch Shin', metres: 27_000, month: '2027-02' },
  { id: 'shiel', name: 'Loch Shiel', metres: 28_000, month: '2027-03' },
  { id: 'lomond', name: 'Loch Lomond', metres: 36_000, month: '2027-03' },
  { id: 'awe', name: 'Loch Awe', metres: 41_000, month: '2027-04' },
  { id: 'ness', name: 'Loch Ness', metres: 37_000, month: '2027-04' },
];

export const TOTAL_METRES = LOCHS.reduce((sum, l) => sum + l.metres, 0);

export const MONTHS = [
  { key: '2027-01', name: 'January', days: 31 },
  { key: '2027-02', name: 'February', days: 28 },
  { key: '2027-03', name: 'March', days: 31 },
  { key: '2027-04', name: 'April', days: 30 },
].map((m) => ({
  ...m,
  metres: LOCHS.filter((l) => l.month === m.key).reduce((s, l) => s + l.metres, 0),
}));

/* ---------- dates ---------- */

const londonParts = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit',
});

/** The calendar date in Scotland right now, whatever the device or server clock zone. */
export function londonToday(now = new Date()) {
  const p = Object.fromEntries(londonParts.formatToParts(now).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}

const DAY = 86_400_000;
const toUTC = (date) => Date.parse(`${date}T00:00:00Z`);

export function addDays(date, n) {
  return new Date(toUTC(date) + n * DAY).toISOString().slice(0, 10);
}

export function daysBetween(from, to) {
  return Math.round((toUTC(to) - toUTC(from)) / DAY);
}

export function isRealDate(date) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const t = toUTC(date);
  return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === date;
}

/** Monday of the week a date falls in. Weeks run Monday to Sunday. */
export function weekStart(date) {
  const day = (new Date(toUTC(date)).getUTCDay() + 6) % 7;
  return addDays(date, -day);
}

/** 'before' is the practice period, 'during' is the challenge, 'after' is the ceilidh. */
export function phaseOn(today) {
  if (today < START) return 'before';
  return today > END ? 'after' : 'during';
}

/* ---------- adding it all up ---------- */

const inOrder = (a, b) =>
  a.date.localeCompare(b.date) ||
  String(a.createdAt).localeCompare(String(b.createdAt)) ||
  a.id.localeCompare(b.id);

/**
 * Practice sessions (dated before 1 January) only count until the challenge
 * starts. From then on they drop out, so everyone begins from zero.
 */
export function entriesInPlay(entries, today) {
  return entries
    .filter((e) => !e.deletedAt)
    .filter((e) => (today < START ? e.date < START : e.date >= START && e.date <= END))
    .sort(inOrder);
}

/**
 * Works out what every entry is worth and the shared total.
 * Gym bonuses are decided here rather than stored, so editing or deleting a
 * session always leaves the weekly limit right.
 */
export function tally(entries, today) {
  const list = entriesInPlay(entries, today);
  const bonuses = new Map();
  const worth = new Map();
  const lochDoneOn = [];
  let total = 0;
  let nextFinish = LOCHS[0].metres;

  for (const e of list) {
    let metres = 0;
    if (e.kind === 'gym') {
      const key = `${e.who} ${weekStart(e.date)}`;
      const used = bonuses.get(key) ?? 0;
      if (used < BONUSES_PER_WEEK) {
        bonuses.set(key, used + 1);
        metres = BONUS_METRES;
      }
    } else {
      metres = e.metres;
    }
    worth.set(e.id, metres);
    total += metres;
    while (lochDoneOn.length < LOCHS.length && total >= nextFinish) {
      lochDoneOn.push(e.date);
      nextFinish += LOCHS[lochDoneOn.length]?.metres ?? Infinity;
    }
  }
  return { list, worth, total, lochDoneOn };
}

/** How many of this person's bonus kilometres are left in the week of `date`. */
export function bonusesLeft(entries, who, date, today) {
  const week = weekStart(date);
  const used = entriesInPlay(entries, today)
    .filter((e) => e.kind === 'gym' && e.who === who && weekStart(e.date) === week).length;
  return Math.max(0, BONUSES_PER_WEEK - used);
}

/** Where the boat is. Anything left over from one loch carries into the next. */
export function positionAt(total) {
  let left = Math.max(0, total);
  for (let index = 0; index < LOCHS.length; index++) {
    const loch = LOCHS[index];
    if (left < loch.metres) {
      return { index, loch, into: left, toGo: loch.metres - left, share: left / loch.metres, finished: false, extra: 0 };
    }
    left -= loch.metres;
  }
  const index = LOCHS.length - 1;
  const loch = LOCHS[index];
  return { index, loch, into: loch.metres, toGo: 0, share: 1, finished: true, extra: left };
}

/** Metres on the clock when loch `index` begins. */
export function lochStart(index) {
  return LOCHS.slice(0, index).reduce((s, l) => s + l.metres, 0);
}

// Being within one short row of the pace still counts as on track.
const SLACK = 2000;

/**
 * Are we on track for the month? The pace is even across each month's days,
 * and only counts days that are over, so nobody wakes up "behind".
 */
export function paceOn(total, today) {
  const phase = phaseOn(today);
  if (phase === 'before') return { phase, daysToStart: daysBetween(today, START) };
  if (phase === 'after') return { phase, reached: total >= TOTAL_METRES };

  const m = MONTHS.findIndex((x) => today.startsWith(x.key));
  const month = MONTHS[m];
  const before = MONTHS.slice(0, m).reduce((s, x) => s + x.metres, 0);
  const target = before + month.metres;
  const daysDone = Number(today.slice(8)) - 1;
  const expected = before + Math.round((month.metres * daysDone) / month.days);
  const daysLeft = month.days - daysDone; // includes today
  const toGo = Math.max(0, target - total);
  const gap = total - expected;

  let status = 'behind';
  if (toGo === 0) status = 'done';
  else if (gap >= SLACK) status = 'ahead';
  else if (gap >= -SLACK) status = 'level';

  return {
    phase, month, monthIndex: m, status, gap, toGo, daysLeft, target,
    monthRowed: Math.min(month.metres, Math.max(0, total - before)),
    monthExpected: expected - before,
    perWeek: daysLeft > 7 ? Math.ceil((toGo * 7) / daysLeft / 100) * 100 : toGo,
  };
}

/* ---------- typing and showing distances ---------- */

/** Reads what someone typed in the km box. Accepts '5', '5.25', '5,25', '5km'. */
export function parseKm(text) {
  const clean = String(text ?? '').trim().toLowerCase().replace(/\s*k(m|ms)?$/, '').replace(',', '.');
  if (!/^(\d+(\.\d*)?|\.\d+)$/.test(clean)) return null;
  return Math.round(Number(clean) * 1000);
}

/** 5000 -> '5', 5250 -> '5.25', 13400 -> '13.4' */
export function km(metres) {
  return (Math.round(metres / 10) / 100).toLocaleString('en-GB', { maximumFractionDigits: 2, useGrouping: false });
}

/** For running totals: 14260 -> '14.3', but never rounds the last few metres away. */
export function roughKm(metres) {
  return km(metres >= 1000 ? Math.round(metres / 100) * 100 : metres);
}

/** Checks an entry before saving. Returns a message in plain words, or null if fine. */
export function problemWith(entry, today) {
  if (!PEOPLE.includes(entry.who)) return 'Pick who was at the gym.';
  if (entry.kind !== 'row' && entry.kind !== 'gym') return 'Pick a row or a gym session.';
  if (entry.kind === 'row') {
    if (!Number.isInteger(entry.metres)) return 'Pop in a distance in km, like 5 or 7.5.';
    if (entry.metres < MIN_ROW_METRES) return 'That needs to be at least 0.1 km.';
    if (entry.metres > MAX_ROW_METRES) return 'That’s over 60 km in one go. Is it in km?';
  }
  if (!isRealDate(entry.date)) return 'Pick a date.';
  if (entry.date > today) return 'That date hasn’t happened yet.';
  if (entry.date > END) return 'The challenge finished on 30 April 2027.';
  if (today >= START && entry.date < START) return 'The challenge starts on 1 January 2027.';
  return null;
}
