// The weather on the loch. It's picked from the date alone, so both phones
// always see the same sky, and it changes nothing but the view.

import { H, WL } from './lochs.js';
import { addDays } from './challenge.js';

const r1 = (n) => Math.round(n * 10) / 10;

export const WEATHER = {
  bright: 'braw out',
  dreich: 'pure dreich',
  showers: 'sun and showers',
  snow: 'snowing',
  mist: 'misty',
  gale: 'blowing a hoolie',
  midges: 'midges! Row faster',
  lights: 'northern lights',
};

// How often each turns up, out of 100. It can snow in April. It's Scotland.
const ODDS = {
  winter: { snow: 26, dreich: 20, bright: 20, mist: 13, gale: 12, showers: 9 },
  spring: { bright: 32, showers: 24, dreich: 17, gale: 12, mist: 11, snow: 4 },
};

const SPECIAL = {
  '2027-01-01': 'bright', // launch day
  '2027-04-21': 'midges', // early, but they've heard you're coming
  '2027-04-30': 'bright',
};

/** A steady number from 0 to 1 for a piece of text. */
function chance(text) {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function draw(date, tries = 0) {
  if (SPECIAL[date]) return SPECIAL[date];
  const month = Number(date.slice(5, 7));
  const odds = month === 12 || month <= 2 ? ODDS.winter : ODDS.spring;
  let left = chance(`${date}/${tries}`) * 100;
  for (const [kind, share] of Object.entries(odds)) {
    left -= share;
    if (left < 0) return kind;
  }
  return 'bright';
}

/** The day's weather. Leans away from repeating yesterday, so there's always a change coming. */
export function weatherOn(date, lochId = '') {
  let kind = draw(date);
  if (!SPECIAL[date] && kind === draw(addDays(date, -1))) kind = draw(date, 1);
  // Loch Ness is a night scene, so its clear skies get something better than sun.
  return lochId === 'ness' && kind === 'bright' ? 'lights' : kind;
}

/* ---------- drawing it ---------- */

/** Marks that fall forever: one path, repeated so it can slide by (dx, dy) without a seam. */
function falling(W, { count, dx, dy, mark, seed }) {
  let d = '';
  for (let i = 0; i < count; i++) {
    const x = chance(`${seed}x${i}`) * (W + Math.abs(dx) * 5) - Math.abs(dx);
    const y = chance(`${seed}y${i}`) * dy;
    for (let k = -1; k * dy < H; k++) d += `M${r1(x + dx * k)},${r1(y + dy * k)}${mark}`;
  }
  return d;
}

const cloudBank = (W, y, fill, opacity, seed) => {
  let blobs = '';
  for (let x = -30, i = 0; x < W + 60; x += 34, i++) {
    blobs += `<ellipse cx="${x}" cy="${r1(y + chance(`${seed}${i}`) * 12)}" rx="${r1(30 + chance(`${seed}r${i}`) * 18)}" ry="${r1(11 + chance(`${seed}h${i}`) * 8)}"/>`;
  }
  return `<g class="bank" fill="${fill}" opacity="${opacity}">${blobs}</g>`;
};

const rainbow = (W) => {
  const colours = ['#e8505b', '#f59b42', '#f9e05e', '#5fc08a', '#4f97d8', '#7d6cc4'];
  const r = Math.min(190, W * 0.44);
  return `<g fill="none" stroke-width="5" opacity=".62">${colours.map((c, i) => `<circle cx="${r1(W * 0.6)}" cy="${WL + 46}" r="${r1(r - i * 5)}" stroke="${c}"/>`).join('')}</g>`;
};

/** Curtains of light: thin upright strips hung from a wandering line. */
const lights = (W) => {
  const curtain = (fill, base, sway, tall, seed) => {
    let strips = '';
    for (let x = -30, i = 0; x < W + 30; x += 7, i++) {
      const foot = base + Math.sin(x / 46 + seed) * sway + Math.sin(x / 21 + seed * 2) * sway * 0.35;
      const h = tall * (0.62 + chance(`${seed}s${i}`) * 0.5);
      strips += `<rect x="${x}" y="${r1(foot - h)}" width="7.6" height="${r1(h)}" opacity="${r1(0.55 + chance(`${seed}o${i}`) * 0.45)}"/>`;
    }
    return `<g fill="url(#${fill})">${strips}</g>`;
  };
  return `<g class="aurora">${curtain('aurora2', 158, 13, 112, 5)}${curtain('aurora', 192, 17, 84, 2)}</g>`;
};

const streak = (x, y, s) => `<path d="M${r1(x)},${y}h${70 * s}q${15 * s},0 ${15 * s},-${9 * s}t-${9 * s},-${7 * s}q-${8 * s},1 -${6 * s},${8 * s}"/>`;

/**
 * Three sheets to slip into the scene: behind the hills, between the hills and
 * the boat, and in front of everything. `night` keeps Loch Ness dark.
 */
export function weatherSheets(kind, W, night) {
  const grey = night ? '#29454f' : '#ccd5d7';
  const bank = night ? '#3b5a62' : '#aebac0';
  const sheet = { defs: '', back: '', middle: '', front: '' };
  const veil = (opacity) => `<rect x="-2" y="-2" width="${W + 4}" height="${WL + 4}" fill="${grey}" opacity="${opacity}"/>`;
  const rain = (count, opacity) => `<path class="rain" d="${falling(W, { count, dx: -30, dy: 130, mark: 'l-3.4,14.600', seed: 'rain' })}" stroke="${night ? '#cfe6ea' : '#ffffff'}" stroke-opacity="${opacity}" stroke-width="1.5" stroke-linecap="round" fill="none"/>`;
  switch (kind) {
    case 'dreich':
      sheet.back = veil(0.72) + cloudBank(W, 142, bank, 0.75, 'a');
      sheet.middle = `<rect x="-2" y="${WL - 110}" width="${W + 4}" height="${H - WL + 112}" fill="${night ? '#1f3942' : '#8a9aa1'}" opacity=".26"/>`;
      sheet.front = rain(34, 0.62);
      break;
    case 'showers':
      sheet.back = rainbow(W);
      sheet.front = rain(13, 0.6);
      break;
    case 'snow':
      sheet.back = veil(0.5);
      sheet.middle = `<path d="M-2,${WL - 5}Q${W * 0.2},${WL - 12} ${W * 0.45},${WL - 5}T${W + 2},${WL - 7}V${WL + 1}H-2Z" fill="#fff" opacity="${night ? 0.5 : 0.85}"/>`;
      sheet.front = `<g stroke="#fff" stroke-linecap="round" fill="none"><path class="snow far" d="${falling(W, { count: 46, dx: -36, dy: 170, mark: 'h0', seed: 'far' })}" stroke-width="2.6" stroke-opacity=".8"/><path class="snow" d="${falling(W, { count: 26, dx: -52, dy: 170, mark: 'h0', seed: 'near' })}" stroke-width="4.4"/></g>`;
      break;
    case 'mist':
      sheet.defs = `<linearGradient id="mist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${night ? '#a9c6c4' : '#ffffff'}" stop-opacity="0"/><stop offset=".5" stop-color="${night ? '#a9c6c4' : '#ffffff'}" stop-opacity="${night ? 0.55 : 0.7}"/><stop offset="1" stop-color="${night ? '#a9c6c4' : '#ffffff'}" stop-opacity="0"/></linearGradient>`;
      sheet.back = veil(0.35);
      sheet.middle = `<g class="mist"><rect x="-80" y="160" width="${W + 160}" height="88" fill="url(#mist)"/><rect x="-80" y="214" width="${W + 160}" height="80" fill="url(#mist)"/></g>`;
      sheet.front = `<g class="mist slow"><rect x="-80" y="306" width="${W + 160}" height="40" fill="url(#mist)" opacity=".5"/></g>`;
      break;
    case 'gale':
      sheet.back = veil(0.28) + cloudBank(W, 138, bank, 0.6, 'g');
      sheet.front = `<g class="wind" stroke="#fff" stroke-opacity=".75" stroke-width="2" stroke-linecap="round" fill="none">${streak(-60, 190, 1)}${streak(-140, 226, 0.8)}${streak(-30, 330, 0.9)}${streak(-170, 158, 0.7)}</g>`;
      break;
    case 'lights':
      sheet.defs = ['aurora', 'aurora2'].map((id, i) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${i ? '#c06be8' : '#6f8cf0'}" stop-opacity="0"/><stop offset=".45" stop-color="${i ? '#a878e8' : '#4fd6b0'}" stop-opacity="${i ? 0.16 : 0.34}"/><stop offset=".9" stop-color="#8dffb0" stop-opacity="${i ? 0.36 : 0.8}"/><stop offset="1" stop-color="#8dffb0" stop-opacity="0"/></linearGradient>`).join('');
      sheet.back = lights(W);
      break;
    default:
  }
  return sheet;
}

/** The midges themselves. Drawn inside the boat, because they will not leave it. */
export function midgeCloud(night) {
  let dots = '';
  for (let i = 0; i < 44; i++) dots += `<circle class="midge m${i % 4}" cx="${r1(-46 + chance(`mx${i}`) * 96)}" cy="${r1(-80 + chance(`my${i}`) * 52)}" r="1.1"/>`;
  return `<g fill="${night ? '#e3ebdc' : '#2b2320'}">${dots}</g>`;
}

export const isWet = (kind) => ['dreich', 'showers', 'snow'].includes(kind);
