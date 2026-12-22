// The picture at the top: the loch, the boat and the two of you rowing it.

import { ART, H, WL, SPAN } from './lochs.js';
import { LOCHS } from './challenge.js';
import { CARGO } from './finds.js';
import { weatherSheets, midgeCloud, isWet } from './weather.js';

const BOAT_Y = WL + 38;
const RULER_Y = 356;
const EDGE = 90; // room for the boat at either shore

const r1 = (n) => Math.round(n * 10) / 10;
const rad = (deg) => (deg * Math.PI) / 180;
const escape = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- the crew ---------- */

// Rowers sit with their backs to the bow, so they look back the way they came.
const CREW = [
  { hip: 26, jumper: '#e8b23a', sleeve: '#cf9724', stripe: '#b8402f', skin: '#f0c3a0', hair: '#5a3a24' },
  { hip: -20, jumper: '#2f5f9e', sleeve: '#244d84', stripe: '#dbe8f4', skin: '#eab892', hair: '#a5532a' },
];
const GUNWALE = -15;
const REST = 0.5; // oars just out of the water
const HEADS = [
  // Beard and a bobble hat
  (c) => `<circle r="8.6" fill="${c.skin}"/><path d="M-8.4,-1Q-9.6,8.6 -2,10.4Q6.6,10 7.4,0Q4,3.6 -1,2.2Q-5,1.6 -8.4,-1Z" fill="${c.hair}"/>
    <path d="M-9.2,-2.6Q-8.4,-12.6 0.6,-12.4Q9.4,-11.6 9,-1.8Z" fill="#b8402f"/><path d="M-10,-4.4L9.6,-3.2V0.4L-10,-0.8Z" fill="#fff4d8"/><circle cx="1.4" cy="-14" r="3.6" fill="#fff4d8"/>
    <circle cx="-4.8" cy="1.6" r="1" fill="#2a1c14"/><path d="M-8.2,2.2q-2.6,1.8 -.2,2.6" fill="${c.skin}"/>`,
  // Stubble-free and a tartan tammy
  (c) => `<circle r="8.6" fill="${c.skin}"/><path d="M2,-7Q9.8,-4 8.6,4.4Q5.4,4 4.8,-1Z" fill="${c.hair}"/>
    <path d="M-12,-6.4Q-10.6,-13.4 0.4,-13Q12.4,-12.4 12,-5.6Q4,-3.4 -12,-6.4Z" fill="#23704f"/><path d="M-9.2,-5.8Q0,-3.6 9.2,-4.8V-2.6Q0,-1.4 -9.2,-3.4Z" fill="#17324f"/>
    <path d="M-5,-12.4L-6.4,-5.6M3.6,-13L3.4,-4.8" stroke="#f0c94b" stroke-width="1"/><circle cx="0" cy="-14" r="2.5" fill="#c8402f"/>
    <circle cx="-4.8" cy="0.8" r="1" fill="#2a1c14"/><path d="M-8.2,1.6q-2.6,1.8 -.2,2.6" fill="${c.skin}"/><path d="M-6.8,5.2q2,1.8 4,.6" fill="none" stroke="#8a4a35" stroke-width="1.1" stroke-linecap="round"/>`,
];

const crewMarkup = (i) => `<g class="rower"><path class="body" fill="none" stroke="${CREW[i].jumper}" stroke-width="15" stroke-linecap="round"/><path class="yoke" fill="none" stroke="${CREW[i].stripe}" stroke-width="3.2"/><g class="head">${HEADS[i](CREW[i])}</g></g>`;
const oarMarkup = (i) => `<g class="oar"><path class="arm" fill="none" stroke="${CREW[i].sleeve}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path class="shaft" stroke="#e9c48c" stroke-width="2.4" stroke-linecap="round"/><path class="blade" stroke="#fff7e6" stroke-width="5.4" stroke-linecap="round"/><circle class="hand" r="3" fill="${CREW[i].skin}"/></g>`;

const teddy = (extra, wet) => `<g transform="translate(-55,-22)">${wet ? '<path d="M0,0V-20" stroke="#6b4a31" stroke-width="1.5"/><path d="M-12,-18Q-10,-30 0,-30T12,-18Q9,-20.500 6,-18Q3,-20.500 0,-18Q-3,-20.500 -6,-18Q-9,-20.500 -12,-18Z" fill="#ffd23d"/><path d="M-6,-18Q-5,-27 0,-30Q5,-27 6,-18Q3,-20.500 0,-18Q-3,-20.500 -6,-18Z" fill="#f2a93b"/>' : ''}<circle cx="-4" cy="-11" r="2.4" fill="#b98347"/><circle cx="4" cy="-11" r="2.4" fill="#b98347"/><circle cy="-7" r="5.4" fill="#c8935a"/><ellipse cx="0" cy="4" rx="6" ry="7" fill="#c8935a"/><path d="M-6,0Q0,-3 6,0L5.6,8H-5.6Z" fill="#ff8a3c"/><path d="M0,-1.4V8" stroke="#fff4d8" stroke-width="1.6"/><ellipse cx="0" cy="-5" rx="2.4" ry="1.8" fill="#ecc797"/><circle cx="-2" cy="-8" r=".8" fill="#2a1c14"/><circle cx="2" cy="-8" r=".8" fill="#2a1c14"/><circle cx="0" cy="-5.8" r=".8" fill="#2a1c14"/>${extra}</g>`;

/** The souvenirs on board, newest marked so it can hop in. */
const stowed = (cargo, layer, fresh) => CARGO.slice(0, cargo)
  .map((c, i) => (c.layer === layer ? `<g class="cargo${fresh && i === cargo - 1 ? ' fresh' : ''}">${c.art}</g>` : '')).join('');

const boatMarkup = (hull, { boat: name, cargo, fresh, weather, index }) => `
  <g class="boat"><g class="bob">
    <path d="M-69,-15V-52" stroke="#6b4a31" stroke-width="2"/>
    <g class="flag"><path d="M-69,-52h-21v13h21Z" fill="#2a5db0"/><path d="M-69,-52l-21,13M-69,-39l-21,-13" stroke="#fff" stroke-width="2.4"/></g>
    ${teddy(stowed(cargo, 'teddy', fresh), isWet(weather))}${stowed(cargo, 'behind', fresh)}${stowed(cargo, 'back', fresh)}${crewMarkup(0)}${crewMarkup(1)}
    <path d="M-72,-18Q0,-9 84,-27Q78,-11 67,4.5H-61Q-69,-4 -72,-18Z" fill="${hull}"/>
    <path d="M-70,-10Q4,-1 78,-17M-65,-2Q-30,3 0,3.4Q40,2 71,-6" fill="none" stroke="#000" stroke-opacity=".17" stroke-width="1.3"/>
    <path d="M-73,-19Q0,-10 85,-28" fill="none" stroke="#fff4dc" stroke-width="3.4" stroke-linecap="round"/>
    <path id="keel" d="M4,-1.6Q40,-3.6 78,-10.6" fill="none"/>
    <text class="boat-name" text-anchor="middle" font-size="${r1(Math.min(9, 128 / Math.max(1, name.length)))}"><textPath href="#keel" startOffset="47%">${escape(name)}</textPath></text>
    ${stowed(cargo, 'side', fresh)}${oarMarkup(0)}${oarMarkup(1)}${weather === 'midges' ? midgeCloud(LOCHS[index].id === 'ness') : ''}
  </g>
  <path class="lap" d="M-84,4Q-70,1 -56,4T-28,4T0,4T28,4T56,4T84,4" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2.2" stroke-linecap="round"/>
  <g class="wake" fill="none" stroke="#fff" stroke-linecap="round"><path d="M-78,7h-26M-86,13h-34M-74,18h-22" stroke-width="2" stroke-opacity=".7"/><path d="M82,6q8,2 12,7M76,11q8,2 11,7" stroke-width="2" stroke-opacity=".6"/></g>
  <g class="splash" fill="#fff"></g></g>`;

const nessieMarkup = (tammy) => `
  <clipPath id="surface"><rect x="-90" y="-140" width="200" height="141"/></clipPath>
  <g class="nessie"><g clip-path="url(#surface)"><g class="rise">
    <path d="M-10,24Q-14,-26 -6,-44Q-2,-58 -14,-62Q-32,-62 -34,-52Q-35,-46 -26,-46Q-19,-46 -18,-40Q-28,-10 -30,24Z" fill="#5fa878"/>
    <path d="M-10,24Q-14,-26 -6,-44Q-2,-58 -14,-62Q-8,-56 -12,-44Q-20,-20 -18,24Z" fill="#47895f"/>
    <path d="M-9,-40l7,4l-6,4M-12,-28l7,4l-6,4M-13,-15l7,4l-6,4" fill="#47895f"/>
    <path d="M6,24Q8,-16 26,-16T46,24ZM54,24Q56,-7 69,-7T84,24Z" fill="#5fa878"/><path d="M26,-16Q38,-14 46,24H36Q38,-4 26,-16ZM69,-7Q79,-5 84,24H75Q78,2 69,-7Z" fill="#47895f"/>
    <g fill="#8fce9f"><circle cx="-24" cy="-8" r="2"/><circle cx="-21" cy="-20" r="1.6"/><circle cx="18" cy="-4" r="2"/><circle cx="24" cy="4" r="1.6"/></g>
    <circle cx="-21" cy="-55" r="3.4" fill="#fff"/><circle cx="-22" cy="-54.6" r="1.8" fill="#142a22"/><path d="M-33,-49q6,3 11,0" fill="none" stroke="#2f6247" stroke-width="1.5" stroke-linecap="round"/><circle cx="-31.4" cy="-54" r=".9" fill="#2f6247"/>
    ${tammy ? '<path d="M-28,-60Q-28,-70 -15,-70Q-1,-69 -3,-60Q-14,-56 -28,-60Z" fill="#b8402f"/><path d="M-25,-60.4Q-14,-57 -5,-60.4V-58Q-14,-55 -25,-58Z" fill="#1d3d66"/><circle cx="-15" cy="-71" r="3" fill="#f0c94b"/>' : ''}
  </g></g><path class="ring" d="M-44,2q10,-4 20,0t20,0t20,0t20,0t20,0t20,0" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.6" stroke-linecap="round"/></g>`;

/* ---------- a loch on its own, used for the wee pictures too ---------- */

function landscape(loch, W, share, still = false, weather = { defs: '', back: '' }) {
  const art = ART[loch.id];
  const l = art.draw(W);
  const t = art.theme;
  const uid = `${loch.id}${still ? '-s' : ''}`;
  const slide = (layer) => `transform="translate(${r1(-SPAN[layer] * share)},0)"`;
  return `
    <defs>
      <linearGradient id="sky-${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset=".12" stop-color="${t.skyTop}"/><stop offset="1" stop-color="${t.sky}"/></linearGradient>
      <linearGradient id="water-${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t.water}"/><stop offset="1" stop-color="${t.low}"/></linearGradient>
      ${weather.defs}
    </defs>
    <rect x="-2" width="${W + 4}" height="${WL + 2}" fill="url(#sky-${uid})"/>
    <g>${l.sky}</g>
    ${weather.back}
    <g data-layer="far" ${slide('far')}>${l.far}</g>
    <g data-layer="mid" ${slide('mid')}>${l.mid}</g>
    <rect x="-2" y="${WL}" width="${W + 4}" height="${H - WL + 2}" fill="url(#water-${uid})"/>
    ${still ? '' : `<clipPath id="under-${uid}"><rect x="-2" y="${WL}" width="${W + 4}" height="${H - WL}"/></clipPath>
    <g clip-path="url(#under-${uid})"><g data-layer="mid" ${slide('mid')}><g opacity=".18" transform="translate(0,${r1(WL * 1.42)}) scale(1,-.42)">${l.mid}</g></g></g>`}
    ${l.front ? `<g data-layer="mid" ${slide('mid')}>${l.front}</g>` : ''}`;
}

function nearShore(loch, W, share) {
  const near = ART[loch.id].draw(W).near;
  return `<g data-layer="near" transform="translate(${r1(-SPAN.near * share)},0)">${near}</g>`;
}

/** A small still picture of a loch, for the nine tiles. */
export function lochPicture(index) {
  const loch = LOCHS[index];
  const W = 300;
  return `<svg viewBox="30 128 240 176" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${landscape(loch, W, 0.5, true)}${nearShore(loch, W, 0.5)}</svg>`;
}

/* ---------- the live scene ---------- */

export class Scene {
  constructor(svg, confettiBox) {
    this.svg = svg;
    this.confettiBox = confettiBox;
    this.view = { index: 0, share: 0, boat: '', home: false, weather: 'bright', cargo: 0, fresh: false };
    this.stroke = REST;
    this.power = 0;
    this.frame = 0;
    new ResizeObserver(() => { if (this.#measure()) this.draw(); }).observe(svg);
    this.#measure();
  }

  #measure() {
    const box = this.svg.getBoundingClientRect();
    if (!box.height) return false;
    const W = Math.round(Math.min(760, Math.max(250, (H * box.width) / box.height)));
    const changed = W !== this.W;
    this.W = W;
    return changed;
  }

  get loch() { return LOCHS[this.view.index]; }
  #x(share) { return mix(EDGE, this.W - EDGE, share); }

  set(view) {
    const before = this.view;
    this.view = { ...before, ...view };
    const redraw = !this.svg.firstChild || ['index', 'boat', 'home', 'weather', 'cargo', 'fresh'].some((k) => before[k] !== this.view[k]);
    if (redraw) this.draw();
    else this.#place();
  }

  draw() {
    if (!this.W) this.#measure();
    if (!this.W) return;
    const { W, loch } = this;
    const art = ART[loch.id];
    const kmLong = loch.metres / 1000;
    let ticks = '';
    for (let k = 0; k <= kmLong; k++) {
      const x = r1(this.#x(k / kmLong));
      const big = k === 0 || k === kmLong || k % 5 === 0;
      ticks += `M${x},${RULER_Y}v${big ? 8 : 4}`;
    }
    let ripples = '';
    for (let i = 0; i < 15; i++) {
      const y = WL + 10 + ((i * i * 13 + i * 7) % 76);
      const len = 10 + ((i * 29) % 24) + (y - WL) * 0.12;
      ripples += `<path data-x="${(i * 61.8) % 100}" d="M0,${y}h${r1(len)}" />`;
    }
    const wx = weatherSheets(this.view.weather, W, loch.id === 'ness');
    this.svg.dataset.weather = this.view.weather;
    this.svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    this.svg.innerHTML = `
      ${landscape(loch, W, this.view.share, false, wx)}
      ${nearShore(loch, W, this.view.share)}
      ${wx.middle}
      <g class="ripples" stroke="#fff" stroke-opacity=".28" stroke-width="1.8" stroke-linecap="round">${ripples}</g>
      ${loch.id === 'ness' ? `<g class="nessie-spot${this.view.home ? ' home' : ''}" transform="translate(0,${WL + 22})">${nessieMarkup(this.view.home)}</g>` : ''}
      <g class="ruler"><path d="M${EDGE},${RULER_Y}H${W - EDGE}" stroke="#fff" stroke-opacity=".45" stroke-width="2"/>
        <path d="${ticks}" stroke="#fff" stroke-opacity=".55" stroke-width="1.4"/>
        <path class="rowed" stroke="${art.theme.accent}" stroke-width="5" stroke-linecap="round"/>
        <text x="${EDGE}" y="${RULER_Y + 24}" text-anchor="middle">0</text><text x="${W - EDGE}" y="${RULER_Y + 24}" text-anchor="middle">${kmLong} km</text></g>
      <g class="boat-spot">${boatMarkup(art.hull, this.view)}</g>
      <g class="find-spot"></g>
      ${wx.front}`;
    const $ = (s) => this.svg.querySelector(s);
    this.el = {
      layers: [...this.svg.querySelectorAll('[data-layer]')],
      boat: $('.boat-spot'), rowed: $('.rowed'), splash: $('.splash'), nessie: $('.nessie-spot'), find: $('.find-spot'),
      ripples: [...this.svg.querySelectorAll('.ripples path')],
      rowers: [...this.svg.querySelectorAll('.rower')], oars: [...this.svg.querySelectorAll('.oar')],
    };
    this.flow = this.flow ?? 0;
    this.#place();
    this.#pose();
  }

  #place(surge = 0) {
    if (!this.el) return;
    const { share } = this.view;
    const x = this.#x(share) + surge;
    this.el.boat.setAttribute('transform', `translate(${r1(x)},${BOAT_Y}) scale(.95)`);
    this.el.rowed.setAttribute('d', share > 0 ? `M${EDGE},${RULER_Y}H${r1(this.#x(share))}` : '');
    for (const g of this.el.layers) g.setAttribute('transform', `translate(${r1(-SPAN[g.dataset.layer] * share)},0)`);
    for (const p of this.el.ripples) {
      const w = this.W + 80;
      const at = (((p.dataset.x / 100) * w - this.flow) % w + w) % w - 50;
      p.setAttribute('transform', `translate(${r1(at)},0)`);
    }
    // Nessie keeps to whichever side the boat isn't.
    this.el.nessie?.setAttribute('transform', `translate(${share > 0.5 ? this.W * 0.2 : this.W * 0.78},${WL + 22})`);
  }

  /** One moment of the rowing stroke. Pull is the first 45%, then swing forward again. */
  #pose() {
    if (!this.el) return;
    const t = this.stroke % 1;
    const pulling = t < 0.45;
    const reach = pulling ? 1 - ease(t / 0.45) : ease((t - 0.45) / 0.55); // 1 = arms out, 0 = oar at chest
    const swing = rad(mix(-36, 40, reach));
    const lift = pulling ? 1 : mix(1, 0.42, Math.sin(Math.PI * ((t - 0.45) / 0.55)));
    const lean = rad(mix(15, -27, reach));
    CREW.forEach((c, i) => {
      const hip = [c.hip, GUNWALE + 5];
      const chest = [hip[0] + 23 * Math.sin(lean), hip[1] - 23 * Math.cos(lean)];
      const head = [hip[0] + 38 * Math.sin(lean * 0.86), hip[1] - 38 * Math.cos(lean * 0.86)];
      const lock = [c.hip - 15, GUNWALE + 2];
      const dir = [Math.sin(swing), Math.cos(swing) * lift];
      const hand = [lock[0] - 15 * dir[0], lock[1] - 13 * Math.cos(swing) * mix(1, 0.8, 1 - lift)];
      const tip = [lock[0] + 38 * dir[0], lock[1] + 38 * dir[1]];
      const neck = [lock[0] + 27 * dir[0], lock[1] + 27 * dir[1]];
      const elbow = bend(chest, hand, 11.5);
      const body = this.el.rowers[i];
      const line = (...p) => `M${p.map(([a, b]) => `${r1(a)},${r1(b)}`).join('L')}`;
      body.querySelector('.body').setAttribute('d', line(hip, chest));
      const across = [Math.cos(lean) * 7.5, Math.sin(lean) * 7.5];
      const mid = [mix(hip[0], chest[0], 0.72), mix(hip[1], chest[1], 0.72)];
      body.querySelector('.yoke').setAttribute('d', line([mid[0] - across[0], mid[1] - across[1]], [mid[0] + across[0], mid[1] + across[1]]));
      body.querySelector('.head').setAttribute('transform', `translate(${r1(head[0])},${r1(head[1])}) rotate(${r1((lean * 180) / Math.PI * 0.45)})`);
      const oar = this.el.oars[i];
      oar.querySelector('.arm').setAttribute('d', line(chest, elbow, hand));
      oar.querySelector('.shaft').setAttribute('d', line(hand, lock, neck));
      oar.querySelector('.blade').setAttribute('d', line(neck, tip));
      const h = oar.querySelector('.hand');
      h.setAttribute('cx', r1(hand[0])); h.setAttribute('cy', r1(hand[1]));
    });
    const wet = this.power > 0.3 && t < 0.2;
    this.el.splash.innerHTML = wet ? CREW.map((c) => {
      const x = c.hip + 8 - t * 60;
      const y = 14 - t * 40;
      return `<circle cx="${r1(x)}" cy="${r1(y)}" r="2.2"/><circle cx="${r1(x + 6)}" cy="${r1(y + 4)}" r="1.5"/><circle cx="${r1(x - 6)}" cy="${r1(y + 3)}" r="1.7"/>`;
    }).join('') : '';
  }

  /** Rows from where the boat is to a new point on the same loch. */
  rowTo(share, seconds) {
    cancelAnimationFrame(this.frame);
    if (calm() || document.hidden || !this.el) {
      this.set({ share });
      return Promise.resolve();
    }
    const from = this.view.share;
    const strokes = Math.max(2, Math.round(seconds / 1.25));
    const start = performance.now();
    const firstStroke = Math.floor(this.stroke) + REST;
    this.svg.classList.add('rowing');
    return new Promise((resolve) => {
      let last = start;
      const tick = (now) => {
        const t = Math.min(1, Math.max(0, now - start) / (seconds * 1000));
        const dt = Math.max(0, now - last) / 1000;
        last = now;
        this.power = Math.min(1, t * 6, (1 - t) * 5);
        this.stroke = firstStroke + strokes * t;
        this.flow += dt * 95 * this.power;
        this.view.share = mix(from, share, ease(t));
        this.#place(Math.sin(this.stroke * Math.PI * 2) * 3 * this.power);
        this.#pose();
        if (t < 1) this.frame = requestAnimationFrame(tick);
        else {
          this.stroke = REST;
          this.power = 0;
          this.svg.classList.remove('rowing');
          this.#place();
          resolve();
        }
      };
      this.frame = requestAnimationFrame(tick);
    });
  }

  /** Something turns up beside the boat. Resolves after a moment, or as soon as it's tapped. */
  spot(find, ms) {
    const x = this.#x(this.view.share);
    const at = x + (this.view.share > 0.5 ? -118 : 118);
    const y = BOAT_Y + (find.air ? -58 : 24);
    this.el.find.setAttribute('transform', `translate(${r1(Math.min(this.W - 42, Math.max(42, at)))},${y}) scale(1.12)`);
    this.el.find.innerHTML = find.air
      ? `<g class="fly">${find.art}</g>`
      : `<clipPath id="spot-line"><rect x="-70" y="-90" width="140" height="91"/></clipPath><g clip-path="url(#spot-line)"><g class="surface">${find.art}</g></g><path d="M-40,1.500q10,-3.400 20,0t20,0t20,0t20,0" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="2" stroke-linecap="round"/>`;
    this.svg.classList.add('spotting');
    return new Promise((resolve) => {
      const box = this.svg.parentElement;
      const done = () => {
        clearTimeout(timer);
        box.removeEventListener('click', done);
        this.svg.classList.remove('spotting');
        this.el.find.replaceChildren();
        resolve();
      };
      const timer = setTimeout(done, ms);
      box.addEventListener('click', done);
    });
  }

  /** Nessie has a proper look at you. Only on the last loch. */
  wave() {
    const n = this.el?.nessie;
    if (!n) return;
    n.classList.remove('hello');
    void n.getBoundingClientRect();
    n.classList.add('hello');
  }

  confetti() {
    if (calm()) return;
    const colours = ['#2a5db0', '#ffffff', ART[this.loch.id].theme.accent, '#c8402f', '#ffffff'];
    const bits = Array.from({ length: 46 }, (_, i) => {
      const b = document.createElement('i');
      const set = (k, v) => b.style.setProperty(k, v);
      set('left', `${Math.random() * 100}%`);
      set('background', colours[i % colours.length]);
      set('--drift', `${Math.round(Math.random() * 90 - 45)}px`);
      set('--spin', `${Math.round(Math.random() * 900 - 450)}deg`);
      set('animation-duration', `${(1.9 + Math.random() * 1.6).toFixed(2)}s`);
      set('animation-delay', `${(Math.random() * 0.7).toFixed(2)}s`);
      return b;
    });
    this.confettiBox.replaceChildren(...bits);
    setTimeout(() => bits.forEach((b) => b.remove()), 4500);
  }
}

/** Where the elbow goes for an arm of two equal parts between two points. */
function bend([ax, ay], [bx, by], part) {
  const dx = bx - ax; const dy = by - ay;
  const d = Math.max(0.01, Math.hypot(dx, dy));
  const out = Math.sqrt(Math.max(0, part * part - (d / 2) ** 2));
  return [(ax + bx) / 2 + (dy / d) * out, (ay + by) / 2 - (dx / d) * out];
}
