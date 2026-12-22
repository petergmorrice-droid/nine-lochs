// The nine lochs: colours, scenery and the odd thing worth saying about each.
// Everything is drawn on a scene 400 units tall, W wide, with the waterline at 262.
// Layers are wider than the scene and slide at different speeds as the boat moves.

export const H = 400;
export const WL = 262;
export const SPAN = { far: 40, mid: 120, near: 300 };

const r1 = (n) => Math.round(n * 10) / 10;

/** Small repeatable random numbers, so a loch looks the same on both phones. */
function rng(seed) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

/* ---------- drawing pieces ---------- */

const poly = (pts, fill, extra = '') =>
  `<path fill="${fill}" ${extra} d="M${pts.map(([x, y]) => `${r1(x)},${r1(y)}`).join('L')}Z"/>`;

/** Rolling ground from points given as [share of width, height above water]. */
function hills(width, pts, fill, base = WL) {
  const p = pts.map(([u, h]) => [u * width, base - h]);
  let d = `M${r1(p[0][0])},${r1(p[0][1])}`;
  for (let i = 0; i < p.length - 1; i++) {
    const [x0, y0] = p[i]; const [x1, y1] = p[i + 1];
    const mx = (x0 + x1) / 2;
    d += `C${r1(mx)},${r1(y0)} ${r1(mx)},${r1(y1)} ${r1(x1)},${r1(y1)}`;
  }
  return `<path fill="${fill}" d="${d}V${base + 2}H${r1(p[0][0])}Z"/>`;
}

/** A cut-paper mountain: light side, shaded side and a snow cap. */
function mountain(cx, scale, { body, shade, snow = [], snowShade = [] }, c) {
  const at = (pts) => pts.map(([x, h]) => [cx + x * scale, WL + 1 - h * scale]);
  return poly(at(body), c.body) + poly(at(shade), c.shade) +
    (snow.length && c.snow ? poly(at(snow), c.snow) : '') +
    (snowShade.length && c.snowShade ? poly(at(snowShade), c.snowShade) : '');
}

const conifer = (x, y, h, fill) => {
  const w = h * 0.36;
  return poly([[x, y - h], [x + w * 0.55, y - h * 0.58], [x + w * 0.3, y - h * 0.58], [x + w * 0.8, y - h * 0.28],
    [x + w * 0.45, y - h * 0.28], [x + w, y], [x - w, y], [x - w * 0.45, y - h * 0.28], [x - w * 0.8, y - h * 0.28],
    [x - w * 0.3, y - h * 0.58], [x - w * 0.55, y - h * 0.58]], fill);
};

/** A Scots pine: bare trunk, flat clumps up top. */
const pine = (x, y, h, leaf, bark) =>
  `<path d="M${r1(x)},${r1(y)}q${r1(h * 0.05)},${r1(-h * 0.4)} ${r1(-h * 0.02)},${r1(-h * 0.85)}m${r1(h * 0.02)},${r1(h * 0.3)}l${r1(h * 0.18)},${r1(-h * 0.14)}" fill="none" stroke="${bark}" stroke-width="${r1(h * 0.055)}" stroke-linecap="round"/>` +
  `<g fill="${leaf}"><ellipse cx="${r1(x)}" cy="${r1(y - h * 0.9)}" rx="${r1(h * 0.24)}" ry="${r1(h * 0.11)}"/>` +
  `<ellipse cx="${r1(x - h * 0.15)}" cy="${r1(y - h * 0.76)}" rx="${r1(h * 0.2)}" ry="${r1(h * 0.08)}"/>` +
  `<ellipse cx="${r1(x + h * 0.2)}" cy="${r1(y - h * 0.72)}" rx="${r1(h * 0.19)}" ry="${r1(h * 0.08)}"/></g>`;

const birch = (x, y, h, leaf, bark) =>
  `<path d="M${r1(x)},${r1(y)}V${r1(y - h * 0.6)}" stroke="${bark}" stroke-width="1.8"/>` +
  `<ellipse cx="${r1(x)}" cy="${r1(y - h * 0.68)}" rx="${r1(h * 0.2)}" ry="${r1(h * 0.34)}" fill="${leaf}"/>`;

/** The near shore: a low bank with trees along it, leaving gaps to see through. */
function shore(W, seed, fill, tree, { gap = [0.42, 0.6], count = 15, min = 20, max = 44, bank = 9 } = {}) {
  const width = W + SPAN.near;
  const rand = rng(seed);
  let out = hills(width + 20, [[-0.05, bank], [0.12, bank * 1.5], [0.3, bank * 0.7], [0.48, bank * 0.35], [0.66, bank * 0.9], [0.84, bank * 1.6], [1.02, bank]], fill);
  for (let i = 0; i < count; i++) {
    const u = (i + rand() * 0.8) / count;
    const h = min + rand() * (max - min);
    if (u > gap[0] && u < gap[1]) continue;
    out += tree(u * width, WL - bank * 0.4, h, rand);
  }
  return out;
}

const gulls = (x, y, fill) =>
  `<g class="gulls" fill="none" stroke="${fill}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">` +
  `<path d="M${x},${y}q5,-5 8,0q4,-5 9,-1"/><path d="M${x + 24},${y + 9}q4,-4 6,0q3,-4 7,-1"/><path d="M${x + 11},${y + 18}q3,-3 5,0q3,-3 6,-1"/></g>`;

const cloud = (x, y, s, fill) =>
  `<path fill="${fill}" d="M${x},${y}h${70 * s}a${8 * s},${8 * s} 0 0 0 -${6 * s},-${13 * s}a${15 * s},${15 * s} 0 0 0 -${27 * s},-${7 * s}a${12 * s},${12 * s} 0 0 0 -${21 * s},${6 * s}a${8 * s},${8 * s} 0 0 0 -${16 * s},${14 * s}Z"/>`;

const sun = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;

/* ---------- mountains with their own shape ---------- */

const BENS = {
  // A'an: a small pointed one
  aan: { body: [[-120, 0], [-80, 28], [-46, 50], [-26, 82], [-8, 104], [2, 108], [20, 84], [46, 60], [84, 30], [130, 0]],
    shade: [[2, 108], [20, 84], [46, 60], [84, 30], [130, 0], [30, 0], [18, 34], [24, 58], [8, 80]],
    snow: [[-26, 82], [-8, 104], [2, 108], [20, 84], [12, 88], [6, 78], [-4, 90], [-14, 76]],
    snowShade: [[2, 108], [20, 84], [12, 88], [6, 82]] },
  // Nevis: big shoulders, flat top, a cliff on one side
  nevis: { body: [[-220, 0], [-170, 34], [-128, 62], [-88, 104], [-50, 134], [-20, 146], [34, 150], [58, 138], [72, 104], [110, 84], [150, 46], [210, 0]],
    shade: [[34, 150], [58, 138], [72, 104], [110, 84], [150, 46], [210, 0], [70, 0], [48, 40], [58, 74], [30, 108]],
    snow: [[-88, 104], [-50, 134], [-20, 146], [34, 150], [30, 116], [14, 126], [0, 102], [-20, 118], [-38, 96], [-58, 108], [-72, 92]],
    snowShade: [[34, 150], [58, 138], [72, 104], [62, 112], [52, 100], [30, 116]] },
  // Lawers: a long ridge with two tops
  lawers: { body: [[-200, 0], [-150, 40], [-104, 66], [-66, 94], [-34, 84], [0, 102], [24, 114], [48, 92], [90, 72], [140, 34], [200, 0]],
    shade: [[24, 114], [48, 92], [90, 72], [140, 34], [200, 0], [60, 0], [40, 40], [46, 66], [26, 88]],
    snow: [[0, 102], [24, 114], [48, 92], [36, 94], [28, 84], [14, 96], [4, 88]],
    snowShade: [[24, 114], [48, 92], [36, 94], [28, 88]] },
  // Lomond: a clean cone with a shoulder
  lomond: { body: [[-190, 0], [-136, 32], [-92, 62], [-60, 76], [-30, 118], [0, 146], [22, 120], [54, 88], [100, 52], [170, 0]],
    shade: [[0, 146], [22, 120], [54, 88], [100, 52], [170, 0], [40, 0], [22, 44], [34, 74], [8, 104]],
    snow: [[-14, 133], [0, 146], [10, 134], [4, 126], [-4, 132]], snowShade: [] },
  // Cruachan: twin peaks
  cruachan: { body: [[-190, 0], [-140, 44], [-100, 74], [-64, 122], [-52, 134], [-30, 108], [-8, 100], [18, 124], [34, 140], [60, 104], [106, 62], [180, 0]],
    shade: [[34, 140], [60, 104], [106, 62], [180, 0], [64, 0], [46, 48], [54, 80], [30, 106], [-8, 100], [-22, 60], [-40, 92], [-52, 134], [-30, 108], [-8, 100], [18, 124]],
    snow: [], snowShade: [] },
};

/* ---------- landmarks ---------- */

const steamship = (x, c) => `
  <g transform="translate(${r1(x)},${WL - 1})">
    <g class="puffs" fill="#fff"><circle cx="4" cy="-46" r="4"/><circle cx="-7" cy="-52" r="6"/><circle cx="-22" cy="-57" r="8"/></g>
    <path d="M-62,-10H64L56,2H-54Z" fill="#fbfaf4"/><path d="M-61,-7H62l-1.5,2.4H-60Z" fill="${c}"/>
    <path d="M-40,-17H38v7H-40Z" fill="#e9dcc0"/><path d="M-46,-19H44v2.4H-46Z" fill="#fbfaf4"/>
    <path d="M1,-42h9v24H1Z" fill="#f0c566"/><path d="M1,-42h9v5H1Z" fill="#2b2f36"/>
    <path d="M-44,-19V-44M36,-19V-40" stroke="#5a4636" stroke-width="1.5"/>
    <g fill="#38505c">${[-34, -26, -18, -10, 16, 24].map((w) => `<rect x="${w}" y="-15.4" width="4" height="3.6"/>`).join('')}</g>
    <path d="M36,-40l-13,3.6l13,3.4Z" fill="#2c5fa8"/>
  </g>`;

const lighthouse = (x) => `
  <g transform="translate(${r1(x)},${WL - 3})">
    <path d="M-46,3Q-20,-9 6,-7Q34,-6 50,3Z" fill="#23414b"/>
    <path d="M-34,-24l12,-8l12,8v17h-24Z" fill="#fdfcf6"/><path d="M-37,-22.5l15,-11l15,11Z" fill="#3a4a55"/>
    <rect x="-25" y="-19" width="5" height="6" fill="#3a4a55"/>
    <path d="M-5,-6L-3,-42H8L10,-6Z" fill="#fdfcf6"/><path d="M-5,-42h15v-3h-15Z" fill="#c94434"/>
    <rect x="-1.5" y="-53" width="8" height="8" fill="#ffd977"/><path d="M-3.5,-53L2.5,-60L8.5,-53Z" fill="#c94434"/>
    <path class="glow" d="M6.5,-51L52,-60V-38L6.5,-47Z" fill="#ffe9a6" opacity=".5"/>
  </g>`;

const crannog = (x) => `
  <g transform="translate(${r1(x)},${WL + 1})">
    <path d="M-34,0V-14M-22,2V-14M-10,3V-14M2,3V-14M14,3V-14M26,2V-14M36,0V-14" stroke="#4a3524" stroke-width="2.4"/>
    <path d="M36,-14.5H96M46,-14V0M60,-14V-1M74,-14V-2M88,-14V-4" stroke="#4a3524" stroke-width="2.2"/>
    <path d="M-40,-17H42v4H-40Z" fill="#6b4c31"/>
    <path d="M-26,-30H28V-17H-26Z" fill="#8a6238"/><path d="M-26,-30H28" stroke="#4a3524" stroke-dasharray="1.6 3" stroke-width="13" stroke-dashoffset="1" transform="translate(0,6.5)" opacity=".35"/>
    <path d="M1,-72Q14,-50 38,-27H-36Q-12,-50 1,-72Z" fill="#c69650"/><path d="M1,-72Q14,-50 38,-27H12Q8,-52 1,-72Z" fill="#a67a3c"/>
    <path d="M-5,-17V-28h9v11Z" fill="#2f2118"/><path d="M-5,-17V-28h9v11Z" fill="#f2a34b" opacity=".65"/>
    <g class="puffs" fill="#fff" opacity=".7"><circle cx="2" cy="-78" r="3"/><circle cx="-4" cy="-85" r="4.5"/><circle cx="-13" cy="-92" r="6"/></g>
  </g>`;

const weeHoose = (x) => `
  <g transform="translate(${r1(x)},${WL + 2})">
    <path d="M-44,1Q-30,-13 0,-13Q32,-13 46,1Z" fill="#5d6c3a"/><path d="M-44,1Q0,-5 46,1Q0,5 -44,1Z" fill="#40331f"/>
    <path d="M-14,-12V-29L0,-38L14,-29V-12Z" fill="#fdfcf4"/><path d="M-18,-27L0,-39.5L18,-27l-2.6,3L0,-35L-15.4,-24Z" fill="#4c5560"/>
    <path d="M8,-36v-7h4.4v10Z" fill="#fdfcf4"/><path d="M-3.4,-12v-9h6.8v9Z" fill="#b8402f"/>
    <path d="M-11,-22h5v5h-5ZM6,-22h5v5H6Z" fill="#f4c860"/>
    ${pine(-28, -9, 32, '#46603f', '#6b4a38')}${pine(30, -9, 26, '#46603f', '#6b4a38')}
  </g>`;

const salmon = (x) => `
  <g class="salmon" transform="translate(${r1(x)},${WL + 12})"><g class="leap">
    <path d="M-11,0Q-3,-6 7,-2Q10,-1 13,-5L12.4,1L14,6Q10,3 7,2Q-3,5 -11,0Z" fill="#e58f76"/><path d="M-11,0Q-3,-6 7,-2Q0,-1 -11,0Z" fill="#8c9aa5"/><circle cx="-7" cy="-1" r=".9" fill="#222"/>
  </g></g>`;

const viaduct = (x) => {
  const n = 8; const w = 21; const top = WL - 44;
  let arches = '';
  for (let i = 0; i < n; i++) {
    const ax = x + i * w;
    arches += `M${ax},${WL + 2}V${top}H${ax + w}V${WL + 2}H${ax + w - 2.6}V${top + 17}A${(w - 5.2) / 2},${(w - 5.2) / 2} 0 0 0 ${ax + 2.6},${top + 17}V${WL + 2}Z`;
  }
  return `
  <g class="train" transform="translate(${x + n * w * 0.5},${top - 1})"><g class="chug">
    <g class="puffs" fill="#fff"><circle cx="45" cy="-19" r="3.6"/><circle cx="36" cy="-24" r="5.6"/><circle cx="22" cy="-28" r="7.6"/></g>
    <path d="M24,-3V-10H34V-13h4v3h3v-4h4v4h5v7Z" fill="#26292c"/><path d="M50,-3h3l-3,-5Z" fill="#b63a32"/>
    ${[-54, -35, -16, 3].map((c) => `<path d="M${c},-3v-8h18v8Z" fill="#8c2f34"/><path d="M${c + 2},-9h14v3h-14Z" fill="#f5e3ae"/>`).join('')}
    <path d="M-54,-2.2H50" stroke="#26292c" stroke-width="1.8" stroke-dasharray="3 2"/>
  </g></g>
  <path fill="#d5c9ae" d="${arches}"/><path d="M${x - 3},${top - 2.4}H${x + n * w + 3}v4H${x - 3}Z" fill="#bcae90"/>`;
};

const glenfinnan = (x) => `
  <g transform="translate(${r1(x)},${WL - 1})">
    <path d="M-30,3Q-12,-7 0,-7T32,3Z" fill="#3c6b45"/>
    <path d="M-9,-6h18v-6H-9Z" fill="#b7ab93"/><path d="M-4,-12L-3,-56H3L4,-12Z" fill="#ded4bd"/><path d="M0,-12V-56H3L4,-12Z" fill="#bcae90"/>
    <path d="M-5.4,-56H5.4v-3.4H-5.4Z" fill="#b7ab93"/>
    <path d="M-1.8,-59.4L-1.4,-68H1.4L1.8,-59.4Z" fill="#5a6b62"/><circle cx="0" cy="-70" r="2" fill="#5a6b62"/>
  </g>`;

const island = (x, w, fill, leaf, seed) => {
  const rand = rng(seed);
  let trees = '';
  for (let i = 0; i < w / 11; i++) {
    const tx = -w / 2 + 9 + i * 11;
    const lift = (1 - Math.abs(tx / (w / 2))) * 7;
    trees += `<ellipse cx="${r1(tx)}" cy="${r1(-7 - lift)}" rx="${r1(7 + rand() * 4)}" ry="${r1(8 + rand() * 6)}" fill="${leaf[i % leaf.length]}"/>`;
  }
  return `<g transform="translate(${r1(x)},${WL + 1})">${trees}<path d="M${-w / 2 - 6},1Q${-w / 4},-7 0,-7T${w / 2 + 6},1Z" fill="${fill}"/></g>`;
};

const wallaby = (x) => `
  <g transform="translate(${r1(x)},${WL + 1})"><g class="hop" fill="#7b5235">
    <path d="M-1,-3Q-12,-2 -17,2" fill="none" stroke="#7b5235" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M-5,0Q-7,-11 1,-14Q4,-19 4,-22L3,-28L6,-24L8,-28.5L8.6,-23Q13,-21.4 12.4,-19.6Q10,-18 8.4,-17.6Q9,-9 5,-5L8,1.4H-1Z"/>
    <path d="M6,-13l5,2.4" stroke="#7b5235" stroke-width="1.8" stroke-linecap="round"/><circle cx="8.6" cy="-21" r=".8" fill="#1b120b"/></g></g>`;

const kilchurn = (x) => `
  <g transform="translate(${r1(x)},${WL + 2})">
    <path d="M-84,2Q-40,-10 0,-9T84,2Z" fill="#6a5a35"/>
    <path d="M-52,-8V-26l5,0v-5h7v5h6v-4h6v4h6V-8Z" fill="#7a5a50"/>
    <path d="M-26,-8V-50h5v-5h6v5h7v-8h4v8h6V-8Z" fill="#8d695a"/><path d="M-10,-8V-50h2v-8h4v8h6V-8Z" fill="#6c4c45"/>
    <path d="M-28,-49a4,4 0 0 1 4,-9a4,4 0 0 1 4,9Z" fill="#8d695a"/>
    <path d="M2,-8V-32h10v-4h6v4h9v-7h5v7h6v-6h7l3,9V-8Z" fill="#7a5a50"/>
    <path d="M44,-8V-36a7,4 0 0 1 14,0V-8Z" fill="#8d695a"/>
    <g fill="#3c2a2c"><path d="M-20,-42h3v6h-3ZM-20,-29h3v6h-3ZM8,-26h3v6H8ZM20,-26h3v6h-3ZM32,-26h3v6h-3ZM49,-30h3v7h-3ZM-44,-20h3v5h-3Z"/><path d="M-12,-8v-9a3,3 0 0 1 6,0v9Z"/></g>
  </g>`;

const urquhart = (x) => `
  <g transform="translate(${r1(x)},${WL + 2})">
    <path d="M-96,2Q-66,-16 -30,-17Q10,-16 34,-22Q56,-24 74,-12L92,2Z" fill="#173639"/>
    <path d="M28,-20V-62h5v-5h6v5h4v-4h4l3,8l2,14h6V-20Z" fill="#48686a"/><path d="M44,-20V-58l6,0l2,14h6V-20Z" fill="#35514f"/>
    <path d="M-34,-15V-30h10v-5h6v5h8l4,5h10v-4h8v9l12,3v-6h6v11Z" fill="#3e5d5c"/>
    <g fill="#f3d27a"><path d="M34,-52h3.4v6H34ZM34,-38h3.4v6H34Z"/></g><path d="M42,-46h3v5h-3ZM-20,-26h4v6h-4ZM0,-22h4v5H0Z" fill="#15292b"/>
  </g>`;

/* ---------- the lochs ---------- */

/** Order matches LOCHS in challenge.js. `theme` also colours the rest of the page. */
export const ART = {
  katrine: {
    theme: { skyTop: '#a9c9d6', sky: '#f3dccb', water: '#4f8190', low: '#2c5866', deep: '#143743', accent: '#f5a55c', paper: '#fbf3ea' },
    title: '#173a46', hull: '#b5452f',
    arrive: 'Glasgow’s tap water comes from here. Help yourselves.',
    done: 'The steamship crew passed you a flask of tea.',
    draw: (W) => ({
      sky: sun(W * 0.76, 168, 19, '#fff3da') + cloud(W * 0.06, 176, 0.8, '#fbeee4'),
      far: hills(W + 40, [[-0.05, 40], [0.15, 74], [0.36, 46], [0.6, 66], [0.84, 92], [1.05, 50]], '#a9bcc6'),
      mid: mountain((W + 120) * 0.34, 0.96, BENS.aan, { body: '#7d9aa3', shade: '#62818c', snow: '#ffffff', snowShade: '#d9e6ec' }) +
        hills(W + 120, [[-0.05, 30], [0.12, 38], [0.3, 16], [0.5, 12], [0.7, 30], [0.88, 48], [1.05, 34]], '#5b7f80') +
        steamship((W + 120) * 0.62, '#b5452f'),
      near: shore(W, 11, '#2f5350', (x, y, h, r) => (r() > 0.45 ? birch(x, y, h, r() > 0.5 ? '#c9713f' : '#a9563a', '#efe6da') : conifer(x, y, h, '#27494a')), { gap: [0.38, 0.62] }),
    }),
  },
  lochy: {
    theme: { skyTop: '#7fb0d2', sky: '#e6eef0', water: '#3b78a0', low: '#1f5478', deep: '#0f3350', accent: '#ffc94d', paper: '#f3f8f9' },
    title: '#0f3350', hull: '#e3a92c',
    arrive: 'Ben Nevis is keeping an eye on you.',
    done: 'The lighthouse keeper’s lent you a lantern.',
    draw: (W) => ({
      sky: cloud(W * 0.6, 150, 0.9, '#ffffff') + cloud(W * 0.02, 186, 0.6, '#ffffff') + gulls(W * 0.68, 172, '#38617f'),
      far: mountain((W + 40) * 0.4, 0.78, BENS.nevis, { body: '#7f9fb8', shade: '#64869f', snow: '#ffffff', snowShade: '#dbe8f1' }),
      mid: hills(W + 120, [[-0.05, 52], [0.12, 40], [0.3, 16], [0.5, 14], [0.66, 26], [0.84, 58], [1.05, 76]], '#4c7590') +
        hills(W + 120, [[-0.05, 24], [0.2, 14], [0.45, 7], [0.7, 12], [1.05, 32]], '#38607a') +
        lighthouse((W + 120) * 0.66),
      near: shore(W, 23, '#1f4353', (x, y, h) => conifer(x, y, h, '#1b3c4b'), { count: 19, min: 18, max: 50, gap: [0.36, 0.7] }),
    }),
  },
  morar: {
    theme: { skyTop: '#e58f8b', sky: '#fbd9a5', water: '#7d6a9b', low: '#54467a', deep: '#2d2550', accent: '#ffb199', paper: '#fdf3ea' },
    title: '#3a2350', hull: '#2f7f86',
    arrive: 'Scotland’s deepest loch, 310 metres down. Mind your phone.',
    done: 'Lunch on the silver sands, and you kept the hamper.',
    draw: (W) => ({
      sky: sun(W * 0.62, 206, 32, '#fff0c4') + `<g fill="#f7b48f" opacity=".75"><rect x="${W * 0.3}" y="184" width="${W * 0.36}" height="4" rx="2"/><rect x="${W * 0.5}" y="172" width="${W * 0.34}" height="3" rx="1.5"/><rect x="${W * 0.06}" y="196" width="${W * 0.28}" height="3" rx="1.5"/></g>`,
      far: poly([[-10, WL], [30, 236], [62, 206], [84, 214], [108, 194], [130, 216], [160, 226], [196, WL]].map(([x, y]) => [x + W * 0.04, y]), '#b27f97') +
        poly([[0, WL], [6, 246], [40, 238], [76, 234], [84, 214], [92, 212], [98, 240], [126, WL]].map(([x, y]) => [x + W * 0.66, y]), '#b27f97'),
      mid: hills(W + 120, [[-0.05, 46], [0.08, 34], [0.2, 10], [0.36, 3], [0.62, 2], [0.8, 14], [0.92, 38], [1.05, 60]], '#705f8c') +
        `<g transform="translate(${r1((W + 120) * 0.5)},${WL + 1})"><path d="M-52,1Q-30,-10 0,-10T54,1Z" fill="#4c3f68"/>${pine(-30, -6, 40, '#3f3659', '#6d4a5c')}${pine(-10, -8, 54, '#4a3f68', '#6d4a5c')}${pine(12, -8, 44, '#3f3659', '#6d4a5c')}${pine(32, -5, 34, '#4a3f68', '#6d4a5c')}</g>`,
      near: `<path fill="#f3e2cd" d="M${(W + 300) * 0.55},${WL + 7}Q${(W + 300) * 0.76},${WL - 9} ${W + 320},${WL - 6}V${WL + 7}Z"/>` +
        shore(W, 31, '#3d3258', (x, y, h) => pine(x, y, h, '#352b4e', '#57405a'), { count: 11, min: 26, max: 52, gap: [0.28, 0.8], bank: 7 }),
    }),
  },
  tay: {
    theme: { skyTop: '#b7cdb7', sky: '#f4ecc8', water: '#55857a', low: '#305e56', deep: '#173f3b', accent: '#f0bb55', paper: '#faf6e6' },
    title: '#1b423c', hull: '#7c3b4f',
    arrive: 'People lived out on the water here 2,500 years ago.',
    done: 'Someone’s thrown you a warm blanket.',
    draw: (W) => ({
      sky: sun(W * 0.2, 176, 15, '#fffbe6') + cloud(W * 0.62, 160, 0.8, '#fbf6df'),
      far: mountain((W + 40) * 0.6, 0.94, BENS.lawers, { body: '#a3b79a', shade: '#8aa184', snow: '#ffffff', snowShade: '#e3ebe0' }),
      mid: hills(W + 120, [[-0.05, 62], [0.1, 54], [0.28, 30], [0.5, 18], [0.72, 24], [0.9, 42], [1.05, 58]], '#7f9a6c') +
        hills(W + 120, [[-0.05, 24], [0.15, 26], [0.35, 10], [0.6, 6], [0.8, 14], [1.05, 26]], '#617f55') +
        crannog((W + 120) * 0.44),
      near: shore(W, 47, '#36584a', (x, y, h, r) => (r() > 0.6 ? birch(x, y, h * 0.9, '#8a9a4d', '#ece7d6') : conifer(x, y, h, '#2f5045')), { count: 14, gap: [0.24, 0.66] }),
    }),
  },
  shin: {
    theme: { skyTop: '#6fa9b4', sky: '#f6e2ac', water: '#437884', low: '#28545f', deep: '#15363f', accent: '#f6cf6a', paper: '#fbf6e6' },
    title: '#15363f', hull: '#c2503a',
    arrive: 'Big skies, and salmon that jump for a living.',
    done: 'A salmon’s jumped right in the boat.',
    draw: (W) => ({
      sky: cloud(W * 0.02, 158, 1.15, '#fbf0cf') + cloud(W * 0.58, 184, 1.3, '#fbf0cf') + cloud(W * 0.42, 142, 0.55, '#dfe6cf'),
      far: hills(W + 40, [[-0.05, 14], [0.12, 22], [0.24, 44], [0.32, 34], [0.42, 54], [0.55, 24], [0.8, 18], [1.05, 26]], '#b3a582'),
      mid: hills(W + 120, [[-0.05, 28], [0.2, 20], [0.45, 10], [0.7, 18], [1.05, 32]], '#96764f') +
        hills(W + 120, [[-0.05, 11], [0.25, 13], [0.5, 4], [0.75, 8], [1.05, 16]], '#7a5743') +
        weeHoose((W + 120) * 0.6),
      front: salmon((W + 120) * 0.36),
      near: shore(W, 59, '#4b3a33', (x, y, h, r) => `<path d="M${r1(x)},${y + 2}q-6,${r1(-h * 0.5)} -9,${r1(-h * 0.8)}m9,${r1(h * 0.8)}q0,${r1(-h * 0.5)} 1,${r1(-h)}m-1,${r1(h)}q5,${r1(-h * 0.4)} 9,${r1(-h * 0.7)}" fill="none" stroke="${r() > 0.5 ? '#8a6a3f' : '#6a5136'}" stroke-width="2" stroke-linecap="round"/>`, { count: 26, min: 12, max: 26, gap: [0.36, 0.74], bank: 8 }),
    }),
  },
  shiel: {
    theme: { skyTop: '#9fcbb9', sky: '#f7f1cf', water: '#3a8079', low: '#1f5a56', deep: '#0f3b3a', accent: '#ff9f80', paper: '#f8f8ec' },
    title: '#0f3b3a', hull: '#2b4f86',
    arrive: 'Glenfinnan’s at the top end. Wave to the steam train.',
    done: 'The train driver’s given you his spare bell.',
    draw: (W) => ({
      sky: cloud(W * 0.64, 152, 0.9, '#ffffff'),
      far: mountain((W + 40) * 0.2, 0.86, BENS.aan, { body: '#a4c2ab', shade: '#8cae98' }) +
        mountain((W + 40) * 0.72, 1.02, BENS.aan, { body: '#97b9a2', shade: '#7fa48e' }),
      mid: hills(W + 120, [[-0.05, 84], [0.08, 68], [0.22, 42], [0.4, 34], [0.6, 36], [0.78, 50], [0.92, 76], [1.05, 92]], '#5f8d6c') +
        viaduct((W + 120) * 0.5 - 40) +
        hills(W + 120, [[-0.05, 30], [0.14, 20], [0.3, 9], [0.5, 6], [0.72, 9], [0.88, 22], [1.05, 36]], '#477655') +
        glenfinnan((W + 120) * 0.32),
      near: shore(W, 67, '#24504a', (x, y, h) => conifer(x, y, h, '#1f4741'), { count: 17, gap: [0.2, 0.74], min: 22, max: 48 }),
    }),
  },
  lomond: {
    theme: { skyTop: '#6fb7dc', sky: '#f3f1cd', water: '#2f86b3', low: '#175f8a', deep: '#0b3c5d', accent: '#ffd83d', paper: '#f7faf0' },
    title: '#0b3c5d', hull: '#d2463a',
    arrive: 'There are real wallabies on one of the islands. Honest.',
    done: 'You’ve picked up a fishing rod for the last stretch.',
    draw: (W) => ({
      sky: sun(W * 0.16, 178, 17, '#fff7c4') + cloud(W * 0.68, 172, 0.85, '#ffffff') + gulls(W * 0.3, 164, '#41718c'),
      far: mountain((W + 40) * 0.5, 0.92, BENS.lomond, { body: '#8facc0', shade: '#7393ab', snow: '#ffffff' }),
      mid: hills(W + 120, [[-0.05, 48], [0.12, 40], [0.3, 20], [0.52, 14], [0.74, 24], [0.92, 44], [1.05, 54]], '#8bb268') +
        hills(W + 120, [[-0.05, 20], [0.2, 16], [0.4, 6], [0.62, 6], [0.82, 17], [1.05, 22]], '#6c9a55') +
        island((W + 120) * 0.3, 74, '#4a7a44', ['#4f8a4a', '#6aa353', '#417a45'], 5) +
        island((W + 120) * 0.64, 96, '#4a7a44', ['#5a9550', '#417a45', '#74ab58'], 9) + wallaby((W + 120) * 0.64 + 60),
      near: shore(W, 71, '#3a7040', (x, y, h, r) => (r() > 0.55 ? daffodils(x, y) : `<path d="M${r1(x)},${y}V${r1(y - h * 0.5)}" stroke="#5b4431" stroke-width="3"/><circle cx="${r1(x)}" cy="${r1(y - h * 0.66)}" r="${r1(h * 0.34)}" fill="#4f8a45"/>`), { count: 20, gap: [0.36, 0.62], min: 26, max: 46 }),
    }),
  },
  awe: {
    theme: { skyTop: '#f0a050', sky: '#fde7ac', water: '#6f7a86', low: '#4b4f63', deep: '#2c2a42', accent: '#ffc06a', paper: '#fdf5e4' },
    title: '#40233a', hull: '#3b6e8f',
    arrive: 'Scotland’s longest loch. One stroke at a time.',
    done: 'The castle’s given you its bunting.',
    draw: (W) => ({
      sky: sun(W * 0.8, 172, 24, '#fff4cf') + `<g fill="#f7bd6d" opacity=".7"><rect x="${W * 0.5}" y="186" width="${W * 0.32}" height="3.6" rx="1.8"/><rect x="${W * 0.7}" y="198" width="${W * 0.26}" height="3" rx="1.5"/></g>`,
      far: mountain((W + 40) * 0.36, 0.94, BENS.cruachan, { body: '#d08a5c', shade: '#b8714f' }),
      mid: hills(W + 120, [[-0.05, 54], [0.12, 42], [0.3, 22], [0.5, 12], [0.72, 24], [0.9, 48], [1.05, 60]], '#a5694c') +
        hills(W + 120, [[-0.05, 18], [0.2, 18], [0.42, 7], [0.66, 7], [0.84, 16], [1.05, 26]], '#7f5a43') +
        kilchurn((W + 120) * 0.57),
      near: shore(W, 83, '#43333f', (x, y, h, r) => (r() > 0.5 ? pine(x, y, h, '#3a2c39', '#6b4545') : gorse(x, y, h)), { count: 17, gap: [0.3, 0.72], min: 22, max: 46 }),
    }),
  },
  ness: {
    theme: { skyTop: '#143247', sky: '#7fb3a4', water: '#22585b', low: '#133d42', deep: '#08262c', accent: '#a8e6a3', paper: '#eef7ee' },
    title: '#f2f7e6', hull: '#a63d57',
    arrive: 'More water than every lake in England and Wales combined. And maybe something else.',
    done: 'There’s a trophy aboard. You’ll have to share it.',
    draw: (W) => ({
      sky: `<circle cx="${W * 0.78}" cy="160" r="40" fill="#f6efc6" opacity=".1"/>` + sun(W * 0.78, 160, 22, '#f8f1cc') + stars(W),
      far: hills(W + 40, [[-0.05, 92], [0.14, 74], [0.34, 44], [0.52, 34], [0.7, 50], [0.88, 84], [1.05, 104]], '#4f8883'),
      mid: hills(W + 120, [[-0.05, 66], [0.12, 50], [0.3, 24], [0.5, 12], [0.74, 24], [0.9, 50], [1.05, 72]], '#2f6466') +
        urquhart((W + 120) * 0.4),
      near: shore(W, 97, '#12383c', (x, y, h) => conifer(x, y, h, '#0f3135'), { count: 18, gap: [0.26, 0.68], min: 22, max: 52 }),
    }),
  },
};

function daffodils(x, y) {
  return [-7, 0, 7].map((d, i) => `<path d="M${r1(x + d)},${y + 3}V${r1(y - 9 - (i % 2) * 4)}" stroke="#4f8a45" stroke-width="1.6"/><circle cx="${r1(x + d)}" cy="${r1(y - 11 - (i % 2) * 4)}" r="3.4" fill="#ffdd45"/><circle cx="${r1(x + d)}" cy="${r1(y - 11 - (i % 2) * 4)}" r="1.4" fill="#f09a2b"/>`).join('');
}
function gorse(x, y, h) {
  return `<ellipse cx="${r1(x)}" cy="${y - 2}" rx="${r1(h * 0.42)}" ry="${r1(h * 0.28)}" fill="#5c5a38"/><g fill="#ffcf4a">${[[-8, -5], [-2, -9], [5, -6], [9, -2], [-4, -2]].map(([a, b]) => `<circle cx="${r1(x + a)}" cy="${y + b}" r="2.1"/>`).join('')}</g>`;
}
function stars(W) {
  const r = rng(7);
  let out = '<g fill="#f8f1cc">';
  for (let i = 0; i < 22; i++) out += `<circle cx="${r1(r() * W)}" cy="${r1(r() * 170)}" r="${r1(0.5 + r() * 0.8)}" opacity="${r1(0.4 + r() * 0.5)}"/>`;
  return `${out}</g>`;
}
