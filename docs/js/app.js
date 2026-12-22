import {
  LOCHS, MONTHS, START, END, TOTAL_METRES, PEOPLE, BONUSES_PER_WEEK,
  londonToday, daysBetween, phaseOn, tally, bonusesLeft, positionAt, lochStart,
  paceOn, parseKm, km, roughKm, problemWith, addDays,
} from './challenge.js';
import { Store, memory, readInvite, inviteLink, checkAccess, checkRepo } from './store.js';
import { Scene, lochPicture, calm } from './scene.js';
import { ART } from './lochs.js';
import { FINDS, PRACTICE_FINDS, CARGO, nextFind, spotted, findPicture } from './finds.js';
import { WEATHER, weatherOn } from './weather.js';

const $ = (id) => document.getElementById(id);
const POLL_MS = 30_000;
const PRACTICE_FROM = '2026-12-01';
const DEFAULT_BOAT = 'Second Wind';

let store;
let scene;
let today = londonToday();
let me = memory.get('lochs.me');
let shown = memory.get('lochs.shown'); // what this phone last animated to
let sailing = false;
let showAll = false;
let editing = null;
let signature = '';

/* ---------- small helpers ---------- */

function make(tag, props = {}, ...children) {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...children.filter((c) => c != null));
  return el;
}

function hint(id, message) {
  $(id).textContent = message ?? '';
  $(id).hidden = !message;
}

const names = () => store.log.crew ?? { a: 'You', b: 'Your crewmate', boat: '' };
const nameOf = (who) => names()[who];
const other = (who) => (who === 'a' ? 'b' : 'a');
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const newId = () => crypto.randomUUID();

const shortDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const longDate = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
const asDate = (d) => new Date(`${d}T00:00:00Z`);

function dayName(date) {
  if (date === today) return 'Today';
  if (date === addDays(today, -1)) return 'Yesterday';
  return longDate.format(asDate(date));
}

let toastTimer;
function toast(message, action) {
  const box = $('toast');
  box.replaceChildren(make('span', { textContent: message }));
  if (action) box.append(make('button', { type: 'button', textContent: action.label, onclick: () => { box.classList.remove('up'); action.run(); } }));
  box.classList.add('up');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => box.classList.remove('up'), action ? 8000 : 5500);
}

/* ---------- the picture ---------- */

function paintTheme(index) {
  const t = ART[LOCHS[index].id].theme;
  const root = document.documentElement.style;
  for (const k of ['skyTop', 'sky', 'water', 'low', 'deep', 'accent', 'paper']) root.setProperty(`--${k}`, t[k]);
  root.setProperty('--title', ART[LOCHS[index].id].title);
  document.querySelector('meta[name=theme-color]').content = t.skyTop;
}

function showPosition(total) {
  const p = positionAt(total);
  paintTheme(p.index);
  scene.set({
    index: p.index, share: p.share, boat: names().boat, home: p.finished,
    weather: weatherOn(today, p.loch.id), cargo: cargoAt(p), fresh: false,
  });
  titles(p);
}

/** One souvenir for each loch finished. Practice doesn't earn any. */
const cargoAt = (p) => (phaseOn(today) === 'before' ? 0 : p.finished ? LOCHS.length : p.index);

function titles(p) {
  const phase = phaseOn(today);
  const place = phase === 'before' ? 'Practice run' : p.finished ? 'All nine lochs' : `Loch ${p.index + 1} of 9`;
  $('where').textContent = `${place}, ${WEATHER[weatherOn(today, p.loch.id)]}`;
  $('lochName').textContent = p.loch.name;
  $('lochLine').textContent = p.finished
    ? (p.extra ? `Rowed end to end, plus ${roughKm(p.extra)} km for the fun of it` : 'Rowed end to end')
    : p.into === 0 ? `${km(p.loch.metres)} km to the far shore`
      : `${roughKm(p.into)} km rowed, ${roughKm(p.toGo)} km to go`;
  $('scene').setAttribute('aria-label', `The two of you in the boat, ${roughKm(p.into)} km along ${p.loch.name}, which is ${km(p.loch.metres)} km long`);
}

function remember(total) {
  shown = { phase: phaseOn(today), total, ids: tally(store.entries, today).list.map((e) => e.id) };
  memory.set('lochs.shown', shown);
}

/** Rows the boat from what this phone last showed to where the log says it is now. */
async function sail() {
  if (sailing || !scene) return;
  sailing = true;
  try {
    for (let leg = 0; ; leg++) {
      const target = tally(store.entries, today).total;
      const from = shown.total;
      if (target === from) break;
      if (target < from) { // a correction
        const to = positionAt(target);
        if (to.index === scene.view.index && !scene.view.home) await scene.rowTo(to.share, 1.4);
        remember(target);
        showPosition(target);
        continue;
      }
      const here = positionAt(from);
      if (here.finished) { remember(target); showPosition(target); break; }
      const shore = lochStart(here.index) + here.loch.metres;
      const find = nextFind(today, from, Math.min(target, shore));
      const reach = find ? find.metres : Math.min(target, shore);
      await scene.rowTo((reach - lochStart(here.index)) / here.loch.metres, Math.min(5, (leg ? 1.9 : 2.6) + (reach - from) / 8000));
      if (find) await spot(find);
      if (reach === shore) await party(here.index, target - shore);
      remember(reach);
      showPosition(reach);
      if (reach === shore && here.index < LOCHS.length - 1) toast(ART[LOCHS[here.index + 1].id].arrive);
      else if (here.loch.id === 'ness' && !find) scene.wave();
    }
  } finally {
    sailing = false;
  }
}

async function spot(find) {
  $('foundTitle').textContent = `${find.name}!`;
  $('foundLine').textContent = find.line;
  $('sceneTitle').hidden = true;
  $('found').hidden = false;
  await scene.spot(find, 3800);
  $('found').hidden = true;
  $('sceneTitle').hidden = false;
}

function party(index, extra) {
  const loch = LOCHS[index];
  const next = LOCHS[index + 1];
  const last = !next;
  const practice = phaseOn(today) === 'before';
  scene.set({ home: last, cargo: practice ? 0 : index + 1, fresh: !practice });
  if (last) scene.wave();
  $('partyTitle').textContent = last ? '240 km. You did it!' : `${loch.name}, rowed!`;
  $('partyLine').textContent = [
    last ? 'Nine lochs, end to end, together.' : `${km(loch.metres)} km between the two of you.`,
    practice ? 'Good practice. The real thing starts on 1 January.' : ART[loch.id].done,
    !last && extra > 0 ? `${roughKm(extra)} km carries over.` : '',
  ].filter(Boolean).join(' ');
  $('partyNext').textContent = last ? 'See all nine lochs' : `On to ${next.name}`;
  $('party').hidden = false;
  $('sceneTitle').hidden = true;
  $('partyTitle').focus({ preventScroll: true });
  scene.confetti();
  return new Promise((resolve) => {
    $('partyNext').onclick = () => {
      $('party').hidden = true;
      $('sceneTitle').hidden = false;
      if (last) $('journeyTitle').scrollIntoView({ behavior: calm() ? 'auto' : 'smooth' });
      resolve();
    };
  });
}

/* ---------- the log form ---------- */

const kindNow = () => $('logForm').elements.kind.value;

function dateLimits(input) {
  const phase = phaseOn(today);
  input.min = phase === 'before' ? PRACTICE_FROM : START;
  input.max = today > END ? END : today;
}

function resetForm() {
  $('distance').value = '';
  $('logWho').value = me ?? 'a';
  dateLimits($('logDate'));
  $('logDate').value = $('logDate').max;
  $('logForm').elements.kind.value = 'row';
  hint('logHint', null);
  updateForm();
}

function quickDistances(who) {
  const recent = store.entries
    .filter((e) => e.kind === 'row' && e.who === who && !e.deletedAt)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((e) => e.metres);
  return [...new Set([...recent.slice(0, 6), 5000, 2000, 10_000])].slice(0, 3).sort((a, b) => a - b);
}

function updateForm() {
  const gym = kindNow() === 'gym';
  const who = $('logWho').value;
  $('rowFields').hidden = gym;
  $('gymFields').hidden = !gym;
  if (gym) {
    const left = bonusesLeft(store.entries, who, $('logDate').value || today, today);
    $('gymFields').textContent = left === 0
      ? 'Both bonus km are in for that week, so this one adds 0 km. It still goes in the logbook.'
      : `Weights, a swim, a class, anything. Adds 1 km to the boat.${left < BONUSES_PER_WEEK ? ' Last bonus of the week.' : ''}`;
    $('logButton').textContent = 'Log gym session';
  } else {
    const metres = parseKm($('distance').value);
    $('logButton').textContent = metres ? `Log ${km(metres)} km` : 'Log it';
    const chips = quickDistances(who);
    if ($('quick').dataset.for !== chips.join()) {
      $('quick').dataset.for = chips.join();
      $('quick').replaceChildren(...chips.map((m) => {
        const b = make('button', { type: 'button', textContent: km(m), onclick: () => { $('distance').value = km(m); hint('logHint', null); updateForm(); } });
        b.setAttribute('aria-label', `${km(m)} km`);
        return b;
      }));
    }
    for (const b of $('quick').children) b.setAttribute('aria-pressed', String(parseKm(b.textContent) === metres));
  }
}

function distanceProblem(typed, metres) {
  const number = metres === null ? 0 : metres / 1000;
  if (number >= 500 && number <= 50_000) return `That’s in km, so ${typed.trim()} would be a very long row. Did you mean ${km(number)}?`;
  return null;
}

function cheer(entry, worth, finishing) {
  const who = nameOf(entry.who);
  if (entry.kind === 'gym') {
    return worth ? `Good work, ${who}. 1 km for the boat.` : `In the logbook, ${who}. Good to keep moving.`;
  }
  const d = km(entry.metres);
  if (finishing) return `${d} km logged. The shore’s in sight.`;
  return pick([
    `Great row, ${who}. ${d} km for the boat.`,
    `Nice one, ${who}. You’re both ${d} km further along.`,
    `Strong work, ${who}. ${d} km closer to the finish.`,
    `${d} km. Every one of them moves the same boat.`,
    `Brilliant, ${who}. ${d} km in the logbook.`,
  ]);
}

async function submitLog(event) {
  event.preventDefault();
  refreshToday();
  const kind = kindNow();
  const metres = kind === 'row' ? parseKm($('distance').value) : 0;
  const entry = { id: newId(), who: $('logWho').value, kind, metres, date: $('logDate').value, createdAt: new Date().toISOString() };
  const problem = (kind === 'row' && distanceProblem($('distance').value, metres)) || problemWith(entry, today);
  if (problem) {
    hint('logHint', problem);
    if (kind === 'row') $('distance').focus();
    return;
  }
  document.activeElement?.blur();
  const before = positionAt(tally(store.entries, today).total);
  const saving = store.put(entry);
  const worth = tally(store.entries, today).worth.get(entry.id) ?? 0;
  toast(cheer(entry, worth, !before.finished && worth >= before.toGo));
  resetForm();
  scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' });
  await saving;
}

/* ---------- the rest of the page ---------- */

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

function renderPace(total) {
  const p = paceOn(total, today);
  let title; let line;
  $('paceBar').hidden = $('paceEnds').hidden = p.phase !== 'during';
  if (p.phase === 'before') {
    title = `${plural(p.daysToStart, 'day')} until you launch`;
    line = 'Have a practice row any time. The boat goes back to zero on 1 January.';
  } else if (p.phase === 'after') {
    title = p.reached ? 'Challenge complete' : `${roughKm(total)} km, rowed together`;
    line = p.reached ? 'All nine lochs, end to end. Well rowed, both of you.' : 'That’s a lot of water covered. You can still add any rows you missed.';
  } else {
    const { month } = p;
    const by = `by the ${month.days}${month.days === 31 ? 'st' : 'th'}`;
    const weekly = p.daysLeft > 7 ? ` That’s about ${roughKm(p.perWeek)} km a week between you.` : '';
    const nextMonth = MONTHS[p.monthIndex + 1]?.name;
    if (p.status === 'done') {
      title = nextMonth ? `${month.name}’s lochs are done` : 'All nine lochs are done';
      line = nextMonth ? `Everything from here is a head start on ${nextMonth}.` : 'Every km from here is for the fun of it.';
    } else if (p.status === 'ahead') {
      title = `Ahead for ${month.name}`;
      line = `${roughKm(p.gap)} km up on the pace. ${roughKm(p.toGo)} km to go ${by}.`;
    } else if (p.status === 'level') {
      title = `On track for ${month.name}`;
      line = `${roughKm(p.toGo)} km to go ${by}.${weekly}`;
    } else {
      title = p.gap < -15_000 ? `Some catching up to do in ${month.name}` : `Just behind for ${month.name}`;
      line = `${roughKm(-p.gap)} km would get you level. ${roughKm(p.toGo)} km to go ${by}.${weekly}`;
    }
    const [fill, mark] = $('paceBar').children;
    fill.style.setProperty('width', `${(p.monthRowed / month.metres) * 100}%`);
    mark.style.setProperty('left', `${(p.monthExpected / month.metres) * 100}%`);
    mark.hidden = p.status === 'done';
    $('paceEnds').children[0].textContent = `${roughKm(p.monthRowed)} km this month`;
    $('paceEnds').children[1].textContent = `${km(month.metres)} km`;
  }
  $('paceTitle').textContent = title;
  $('paceLine').textContent = line;
}

const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];

function renderJourney({ total, list, lochDoneOn }, seen) {
  const p = positionAt(total);
  const done = lochDoneOn.length;
  $('journeyTitle').replaceChildren(make('strong', { textContent: roughKm(total) }), ` of ${km(TOTAL_METRES)} km`);
  $('journeyLine').textContent = list.length === 0
    ? 'Nine lochs ahead of you. The first row gets things moving.'
    : `${WORDS[done]} ${done === 1 ? 'loch' : 'lochs'} down${done < 9 ? `, ${WORDS[9 - done].toLowerCase()} to go` : ''}. ${plural(list.length, 'session')} between the two of you.`;
  $('spotLine').textContent = phaseOn(today) === 'before'
    ? `${FINDS.length} surprises are waiting out there from 1 January.`
    : seen.size === 0 ? `${FINDS.length} surprises are out there. Tap a loch to see what you’ve spotted.`
      : `${seen.size} of ${FINDS.length} surprises spotted. Tap a loch to see them.`;
  const tiles = $('lochs');
  if (!tiles.children.length) {
    tiles.append(...LOCHS.map((loch, i) => {
      const pic = make('div', { className: 'pic' });
      pic.innerHTML = lochPicture(i);
      pic.append(make('span', { className: 'postmark' }), make('i', { className: 'fill' }));
      const dots = make('span', { className: 'dots' }, ...FINDS.filter((f) => f.loch === i).map(() => make('i')));
      return make('li', {}, make('button', { type: 'button', onclick: () => openLoch(i) },
        pic, make('strong', { textContent: loch.name.replace('Loch ', '') }), make('span', { className: 'when' }), dots));
    }));
  }
  LOCHS.forEach((loch, i) => {
    const li = tiles.children[i];
    const state = i < done ? 'done' : i === p.index ? 'now' : 'ahead';
    li.className = state;
    li.querySelector('.postmark').textContent = state === 'done' ? `Rowed ${shortDate.format(asDate(lochDoneOn[i]))}` : '';
    li.querySelector('.fill').style.setProperty('width', `${state === 'now' ? p.share * 100 : 0}%`);
    const month = MONTHS.find((m) => m.key === loch.month).name.slice(0, 3);
    li.querySelector('.when').textContent = `${month}, ${km(loch.metres)} km`;
    const here = FINDS.filter((f) => f.loch === i);
    here.forEach((f, n) => li.querySelectorAll('.dots i')[n].classList.toggle('seen', seen.has(f.id)));
    li.querySelector('button').setAttribute('aria-label', `${loch.name}, ${km(loch.metres)} km, ${state === 'done' ? 'rowed' : state === 'now' ? 'you’re here' : 'still ahead'}. ${here.filter((f) => seen.has(f.id)).length} of ${here.length} surprises spotted.`);
  });
}

/** A loch's own page: what you spotted there and what came aboard. */
function openLoch(index) {
  const loch = LOCHS[index];
  const sums = tally(store.entries, today);
  const seen = spotted(sums, today);
  const p = positionAt(sums.total);
  const practice = phaseOn(today) === 'before';
  const doneOn = sums.lochDoneOn[index];
  const reached = Boolean(doneOn) || index === p.index;
  $('lochTitle').textContent = loch.name;
  $('lochFacts').textContent = doneOn ? `${km(loch.metres)} km, rowed end to end by ${shortDate.format(asDate(doneOn))}.`
    : index === p.index ? `${roughKm(p.into)} of ${km(loch.metres)} km rowed.`
      : `${km(loch.metres)} km, still ahead of you.`;
  $('lochCargo').textContent = doneOn && !practice ? `Came aboard here: ${CARGO[index].name}.` : '';
  const finds = practice ? (index === 0 ? PRACTICE_FINDS : []) : reached ? FINDS.filter((f) => f.loch === index) : [];
  $('lochNote').textContent = practice ? 'The real surprises start on 1 January.' : reached ? '' : 'Three things to spot when you get here.';
  $('lochNote').hidden = !$('lochNote').textContent;
  $('lochCargo').hidden = !$('lochCargo').textContent;
  $('lochFinds').replaceChildren(...finds.map((f) => {
    const at = seen.get(f.id);
    const pic = make('div', { className: 'find-pic' });
    if (at) pic.innerHTML = findPicture(f, ART[loch.id].theme);
    else pic.textContent = '?';
    return make('li', { className: at ? 'seen' : '' }, pic, make('div', {},
      make('strong', { textContent: at ? f.name : 'Still out there' }),
      make('span', { textContent: at ? f.line : 'Keep rowing.' }),
      at ? make('small', { textContent: `Spotted ${shortDate.format(asDate(at.date))}` }) : null));
  }));
  $('lochDialog').showModal();
  $('lochDialog').scrollTop = 0;
}

function renderActivity({ list, worth }, seen, offline) {
  const newest = [...list].reverse();
  const visible = showAll ? newest : newest.slice(0, 6);
  $('moreButton').hidden = showAll || newest.length <= visible.length;
  if (!newest.length) {
    $('activity').replaceChildren(make('p', { className: 'quiet', textContent: 'Nothing yet. Your first session will show up here.' }));
    return;
  }
  const foundBy = new Map();
  for (const f of [...PRACTICE_FINDS, ...FINDS]) {
    const at = seen.get(f.id);
    if (at) foundBy.set(at.entry, [...(foundBy.get(at.entry) ?? []), f.name]);
  }
  const out = [];
  let day = null;
  for (const e of visible) {
    if (e.date !== day) {
      day = e.date;
      out.push(make('h3', { textContent: dayName(day) }), make('ul'));
    }
    const value = worth.get(e.id);
    const what = e.kind === 'row' ? 'rowed' : 'was at the gym';
    const note = store.isWaiting(e.id) ? (offline ? 'Waiting for signal' : 'Saving') : e.kind === 'gym' ? (value ? 'Bonus' : 'Both bonuses already in') : '';
    const button = make('button', { type: 'button', onclick: () => openEdit(e.id) },
      make('span', { className: 'what' }, make('b', { textContent: nameOf(e.who) }), ` ${what}`, note ? make('small', { textContent: note }) : null,
      foundBy.has(e.id) ? make('small', { className: 'spotted', textContent: `Spotted: ${foundBy.get(e.id).map((n) => n.replace(/^An? /, '')).join(', ')}` }) : null),
      make('span', { className: 'worth', textContent: `${km(value)} km` }),
      make('span', { className: 'edit', textContent: 'Edit' }));
    out.at(-1).append(make('li', {}, button));
  }
  $('activity').replaceChildren(...out);
}

function renderProblem(problem) {
  const box = $('problem');
  box.hidden = !problem;
  if (!problem) return;
  let message = problem.message;
  if (problem.kind === 'offline') {
    message = store.waiting ? 'No signal just now. Your session’s safe on this phone and will join the log when you’re back online.' : 'No signal just now, so this is the last log we saw.';
  }
  box.replaceChildren(message);
  if (['key', 'missing', 'readonly'].includes(problem.kind)) {
    box.append(' ', make('button', { type: 'button', textContent: 'Use a new invite link', onclick: () => showGate() }));
  }
}

function render(problem = null) {
  const sums = tally(store.entries, today);
  const now = JSON.stringify([store.log, today, store.waiting, problem?.kind, showAll, me]);
  if (now === signature) return sums;
  signature = now;
  renderProblem(problem);
  const crew = names();
  for (const id of ['logWho', 'editWho']) {
    const value = $(id).value;
    $(id).replaceChildren(...PEOPLE.map((w) => make('option', { value: w, textContent: crew[w] })));
    $(id).value = value || me || 'a';
  }
  renderPace(sums.total);
  const seen = spotted(sums, today);
  renderJourney(sums, seen);
  renderActivity(sums, seen, problem?.kind === 'offline');
  updateForm();
  return sums;
}

function refreshToday() {
  const now = londonToday();
  if (now === today) return;
  const untouched = $('logDate').value === $('logDate').max;
  today = now;
  dateLimits($('logDate'));
  if (untouched) $('logDate').value = $('logDate').max;
}

/** Runs whenever the log might have changed, here or on the other phone. */
function changed(problem) {
  if (!store.log.crew) { if (problem) renderProblem(problem); return; }
  refreshToday();
  const phase = phaseOn(today);
  const sums = render(problem);
  if (!shown || shown.phase !== phase) {
    // First look on this phone, or the slate has just been wiped for 1 January.
    remember(sums.total);
    showPosition(sums.total);
    return;
  }
  const sky = weatherOn(today, LOCHS[scene.view.index].id);
  if ((scene.view.boat !== names().boat || scene.view.weather !== sky) && !sailing) showPosition(shown.total);
  const known = new Set(shown.ids);
  const fresh = sums.list.filter((e) => !known.has(e.id));
  const theirs = fresh.filter((e) => e.who !== me);
  if (fresh.length && fresh.length === theirs.length && !sailing) {
    const who = nameOf(other(me));
    const metres = theirs.reduce((s, e) => s + sums.worth.get(e.id), 0);
    toast(theirs.length === 1
      ? (theirs[0].kind === 'row' ? `${who} rowed ${km(metres)} km for the boat.` : `${who} was at the gym. ${metres ? '1 km for the boat.' : 'It’s in the logbook.'}`)
      : `${who}’s been busy: ${plural(theirs.length, 'session')}, ${km(metres)} km for the boat.`);
    shown.ids = sums.list.map((e) => e.id);
    memory.set('lochs.shown', shown);
  }
  sail();
}

/* ---------- fixing mistakes ---------- */

function openEdit(id) {
  const e = store.log.entries[id];
  if (!e || e.deletedAt) return;
  editing = id;
  $('editKmField').hidden = e.kind !== 'row';
  $('editKm').value = e.kind === 'row' ? km(e.metres) : '';
  $('editWho').value = e.who;
  dateLimits($('editDate'));
  $('editDate').value = e.date;
  hint('editHint', null);
  $('editDialog').showModal();
}

function submitEdit(event) {
  event.preventDefault();
  const old = store.log.entries[editing];
  const typed = $('editKm').value;
  const metres = old.kind === 'row' ? parseKm(typed) : 0;
  const entry = { ...old, metres, who: $('editWho').value, date: $('editDate').value };
  const problem = (old.kind === 'row' && distanceProblem(typed, metres)) || problemWith(entry, today);
  if (problem) return hint('editHint', problem);
  $('editDialog').close();
  if (JSON.stringify(entry) === JSON.stringify(old)) return undefined;
  toast('Fixed. The boat’s where it should be.');
  return store.put(entry);
}

function deleteEntry() {
  const entry = store.log.entries[editing];
  $('editDialog').close();
  store.put({ ...entry, deletedAt: new Date().toISOString() });
  toast('Deleted.', { label: 'Undo', run: () => store.put(entry) });
}

/* ---------- crew and invites ---------- */

function openCrew({ first = false, inviteOnly = false } = {}) {
  const crew = store.log.crew;
  const dialog = $('crewDialog');
  dialog.classList.toggle('first', first);
  dialog.classList.toggle('invite-only', inviteOnly);
  $('nameA').value = crew?.a ?? '';
  $('nameB').value = crew?.b ?? '';
  $('boatName').value = crew ? crew.boat : DEFAULT_BOAT;
  $('crewForm').elements.me.value = me ?? 'a';
  labelMe();
  hint('crewHint', null);
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}

function labelMe() {
  const spans = $('meField').querySelectorAll('span');
  spans[0].textContent = $('nameA').value.trim() || 'First rower';
  spans[1].textContent = $('nameB').value.trim() || 'Second rower';
}

async function submitCrew(event) {
  event.preventDefault();
  const crew = { a: $('nameA').value.trim(), b: $('nameB').value.trim(), boat: $('boatName').value.trim() };
  if (!crew.a || !crew.b) return hint('crewHint', 'Add both names first.');
  if (crew.a.toLowerCase() === crew.b.toLowerCase()) return hint('crewHint', 'Same name twice? Add an initial so you can tell who’s who.');
  const first = $('crewDialog').classList.contains('first');
  me = $('crewForm').elements.me.value;
  memory.set('lochs.me', me);
  let saving = null;
  if (first || JSON.stringify(crew) !== JSON.stringify(store.log.crew)) saving = store.putCrew(crew);
  else changed(null);
  resetForm();
  if (!first) return $('crewDialog').close();
  // The very first save proves the key works, before the link goes to anyone else.
  event.submitter.disabled = true;
  const problem = await saving;
  event.submitter.disabled = false;
  if (problem) return hint('crewHint', problem.message);
  return openCrew({ inviteOnly: true });
}

async function shareInvite() {
  const url = inviteLink(store.access);
  const text = 'Join me for Nine Lochs: 240 km of rowing between us, January to April. Open this link to get started.';
  try {
    if (navigator.share) { await navigator.share({ title: 'Nine Lochs', text, url }); return; }
    await navigator.clipboard.writeText(url);
    $('shareButton').textContent = 'Copied. Paste it in a message';
  } catch (e) {
    if (e.name === 'AbortError') return;
    prompt('Copy this link and send it over:', url);
  }
}

function askWho() {
  for (const b of $('meDialog').querySelectorAll('[data-me]')) {
    b.textContent = nameOf(b.dataset.me);
    b.onclick = () => {
      me = b.dataset.me;
      memory.set('lochs.me', me);
      $('meDialog').close();
      resetForm();
      changed(null);
    };
  }
  if (!$('meDialog').open) $('meDialog').showModal();
}

/* ---------- getting aboard ---------- */

function showGate(message) {
  $('app').hidden = true;
  $('gate').hidden = false;
  hint('joinHint', message);
  const owner = location.hostname.endsWith('.github.io') ? location.hostname.split('.')[0] : '';
  if (owner && !$('setupRepo').value) $('setupRepo').value = `${owner}/rowing-log`;
  $('newRepo').href = `https://github.com/new?${new URLSearchParams({ name: 'rowing-log', description: 'Our Nine Lochs log', visibility: 'private' })}`;
  $('newKey').href = `https://github.com/settings/personal-access-tokens/new?${new URLSearchParams({
    name: 'Nine Lochs', description: 'Lets the rowing app read and write our log',
    expires_in: String(Math.min(365, Math.max(30, daysBetween(today, addDays(END, 31))))), contents: 'write',
  })}`;
}

async function join(access, hintId, button) {
  const label = button?.textContent;
  if (button) { button.disabled = true; button.textContent = 'Checking…'; }
  try {
    await checkRepo(access);
    if (!Store.remember(access)) {
      memory.set('lochs.shown', null);
      shown = null;
    }
    start(access);
  } catch (e) {
    showGate();
    hint(hintId, e.message);
  } finally {
    if (button) { button.disabled = false; button.textContent = label; }
  }
}

function submitJoin(event) {
  event.preventDefault();
  const access = readInvite($('invite').value);
  if (!access) return hint('joinHint', 'That doesn’t look like the whole link. Copy it again from your message.');
  return join(access, 'joinHint', event.submitter);
}

function submitSetup(event) {
  event.preventDefault();
  const access = checkAccess({ repo: $('setupRepo').value, token: $('setupKey').value });
  if (!access) return hint('setupHint', 'Check both boxes. The name looks like your-name/rowing-log and the key starts with github_pat_.');
  return join(access, 'setupHint', event.submitter);
}

async function start(access) {
  $('gate').hidden = true;
  $('app').hidden = false;
  signature = '';
  store = new Store(access, changed);
  scene ??= new Scene($('scene'), $('confetti'));
  resetForm();
  if (store.log.crew) changed(null); // straight in from this phone's copy
  else showPosition(0);
  const problem = await store.sync();
  if (!store.log.crew) {
    if (!problem) openCrew({ first: true });
  } else if (!me) {
    askWho();
  }
}

function wire() {
  $('logForm').addEventListener('submit', submitLog);
  $('logForm').addEventListener('input', () => { hint('logHint', null); updateForm(); });
  $('editForm').addEventListener('submit', submitEdit);
  $('deleteButton').addEventListener('click', deleteEntry);
  $('crewForm').addEventListener('submit', submitCrew);
  $('crewForm').addEventListener('input', labelMe);
  $('crewButton').addEventListener('click', () => openCrew());
  $('shareButton').addEventListener('click', shareInvite);
  $('moreButton').addEventListener('click', () => { showAll = true; render(); });
  $('joinForm').addEventListener('submit', submitJoin);
  $('setupForm').addEventListener('submit', submitSetup);
  for (const b of document.querySelectorAll('[data-close]')) b.addEventListener('click', () => b.closest('dialog').close());
  // Names and who's who have to be settled before anything else.
  $('meDialog').addEventListener('cancel', (e) => e.preventDefault());
  $('crewDialog').addEventListener('cancel', (e) => { if (!store.log.crew) e.preventDefault(); });

  const wake = () => { if (!document.hidden && store && !$('app').hidden) store.sync(); };
  document.addEventListener('visibilitychange', wake);
  addEventListener('online', wake);
  setInterval(wake, POLL_MS);
  addEventListener('hashchange', () => { if (readInvite(location.href)) location.reload(); });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}

wire();
paintTheme(0);
const invite = readInvite(location.href);
if (location.hash) history.replaceState(null, '', location.pathname);
const saved = Store.savedAccess();
if (invite && (invite.repo !== saved?.repo || invite.token !== saved?.token)) join(invite, 'joinHint');
else if (saved) start(saved);
else showGate();
