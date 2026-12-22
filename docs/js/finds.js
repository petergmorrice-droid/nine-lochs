// Things to spot on the way down each loch, and what comes aboard at the end.
// SPOILERS BELOW. If you're one of the two dads, look away now.
//
// `at` is how far along its loch each one is, in metres. Pictures sit on a
// waterline at y = 0, about 60 wide; anything below the line is under water.
// `air` ones fly instead.

import { LOCHS, lochStart, START } from './challenge.js';

const eye = (x, y, r = 1.2) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#1d1712"/>`;
const steam = (x, y) => `<path d="M${x},${y}q-3,-4 0,-7t0,-7M${x + 6},${y + 1}q-3,-4 0,-7t0,-6" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".85"/>`;

const DUCK = { id: 'duck', at: 1000, name: 'A rubber duck', line: 'Escaped at bathtime. The real surprises start on 1 January.',
  art: `<path d="M-20,4Q-24,-12 -10,-13Q-2,-13 0,-16H14Q24,-12 24,-19Q29,-4 18,4Z" fill="#ffd23d"/><path d="M-4,-9Q8,-12 15,-6Q8,1 -1,-2Z" fill="#f2b521"/><circle cx="-8" cy="-21" r="10.500" fill="#ffd23d"/><path d="M-17,-22Q-27,-23 -27,-18.500Q-22,-15 -16,-17.500Z" fill="#f07f2e"/>${eye(-11, -24, 1.6)}` };

const BY_LOCH = {
  katrine: [
    { id: 'otter', at: 2400, name: 'An otter', line: 'Flat on its back in the middle of the day. Remember that?',
      art: `<path d="M20,-3Q32,-9 34,-2Q28,2 18,2Z" fill="#6b452c"/><ellipse cx="2" cy="-3" rx="22" ry="8" fill="#7d5335"/><ellipse cx="2" cy="-6.500" rx="17" ry="5" fill="#d6b48c"/><circle cx="-21" cy="-9" r="8.500" fill="#7d5335"/><ellipse cx="-24" cy="-8" rx="5.500" ry="4.500" fill="#d6b48c"/><ellipse cx="-27.500" cy="-10" rx="2" ry="1.500" fill="#2a1c14"/><circle cx="-16" cy="-16.500" r="2.200" fill="#6b452c"/><path d="M-25,-13.500q2,1.600 4,0" fill="none" stroke="#2a1c14" stroke-width="1.300" stroke-linecap="round"/><path d="M-7,-9q3,-6 7,-3M9,-9q-1,-6 -6,-5" fill="none" stroke="#6b452c" stroke-width="3.600" stroke-linecap="round"/><path d="M-3,-13q4,-6 8,0q-4,3 -8,0Z" fill="#f4e4d0"/><path d="M19,-7l5,-6M23,-5l7,-5" stroke="#6b452c" stroke-width="3.600" stroke-linecap="round"/>` },
    { id: 'lady', at: 6700, name: 'The Lady of the Lake', line: 'No sword, but she’s made you a cuppa.',
      art: `<path d="M-13,6Q-14,-9 -5,-17L6,-15Q10,-4 16,6Z" fill="#dfeef0"/><path d="M-3,-15Q-7,-2 -7,6M3,-15Q4,-4 8,6" fill="none" stroke="#a9c9cf" stroke-width="1.600"/><path d="M0,-14V-27" stroke="#f0c3a0" stroke-width="7" stroke-linecap="round"/><path d="M-10,-45H9V-32Q9,-28 5,-28H-6Q-10,-28 -10,-32Z" fill="#c8402f"/><path d="M9,-42q8,0 8,5t-8,5" fill="none" stroke="#c8402f" stroke-width="3"/><path d="M-10,-41H9" stroke="#fff" stroke-width="2"/><path d="M-6,-31q3,-4 6,-1t5,0" fill="none" stroke="#f0c3a0" stroke-width="4.400" stroke-linecap="round"/>${steam(-4, -47)}` },
    { id: 'squirrel', at: 10_900, name: 'A red squirrel on a log', line: 'Going your way, and not offering to paddle.',
      art: `<rect x="-29" y="-7" width="58" height="14" rx="7" fill="#7a5535"/><ellipse cx="26" cy="0" rx="4.500" ry="7" fill="#d9b585"/><path d="M8,-7Q26,-9 24,-28Q22,-41 10,-37Q18,-32 13,-24Q8,-17 6,-9Z" fill="#c65a22"/><path d="M-6,-6Q-7,-22 3,-23Q12,-21 11,-6Z" fill="#d96b2b"/><path d="M-5,-7Q-6,-18 0,-19Q4,-13 2,-7Z" fill="#f8e6d0"/><circle cx="-4" cy="-27" r="7" fill="#d96b2b"/><path d="M-3,-32l1,-8l4,6Z" fill="#c65a22"/><circle cx="-11" cy="-26" r="1.300" fill="#2a1c14"/>${eye(-6, -28.5, 1.3)}<path d="M2,-17q-6,0 -9,-1" stroke="#c65a22" stroke-width="3" stroke-linecap="round"/><circle cx="-9" cy="-18" r="2.800" fill="#7a4a22"/>` },
  ],
  lochy: [
    { id: 'cone', at: 3100, name: 'A traffic cone', line: 'It’s a long way from Glasgow.',
      art: `<g transform="rotate(-13)"><path d="M-21,-2H21V5H-21Z" fill="#d9591f"/><path d="M-14,-2L-4,-39H4L14,-2Z" fill="#f4762f"/><path d="M-11.300,-12L-8.300,-23H8.300L11.300,-12Z" fill="#fff"/><path d="M4,-39L14,-2H6L0,-39Z" fill="#000" opacity=".1"/></g>` },
    { id: 'stag', at: 8300, name: 'A stag, out for a swim', line: 'They really do this. He’s making it look easy.',
      art: `<path d="M-2,4Q0,-14 -8,-20L4,-23Q18,-12 22,4Z" fill="#9a5f36"/><path d="M4,-23Q18,-12 22,4H14Q12,-10 -1,-18Z" fill="#7f4c2a"/><path d="M-24,-17Q-20,-21 -12,-26Q-4,-31 3,-25Q5,-17 -4,-16Q-14,-14 -21,-12Q-26,-13 -24,-17Z" fill="#a9693d"/><circle cx="-24" cy="-15.500" r="2.200" fill="#2a1c14"/>${eye(-9, -23, 1.5)}<path d="M2,-27l9,-3l-6,7Z" fill="#7f4c2a"/><path d="M-3,-28Q-10,-38 -6,-49M-6.500,-36L-15,-41M-7,-42L-13,-49M1,-28Q8,-36 7,-48M6,-37L15,-41M7.500,-43L14,-49" fill="none" stroke="#e6d3b3" stroke-width="2.600" stroke-linecap="round"/>` },
    { id: 'wellie', at: 13_600, name: 'One left wellie', line: 'Somebody’s hopping about out there.',
      art: `<g transform="rotate(-20)"><path d="M-7,-34H12V-8Q14,4 4,5H-20Q-26,4 -24,-4Q-20,-9 -8,-10Z" fill="#2f7350"/><path d="M5,-34H12V-8Q14,4 4,5H0Q8,-2 5,-12Z" fill="#235a3e"/><path d="M-8.500,-38H13.500V-31H-8.500Z" fill="#4a9a70"/><path d="M-25,1H8V6H-23Z" fill="#1b3d2c"/><path d="M-2,-26h6v5h-6Z" fill="#f4c84a"/></g>` },
  ],
  morar: [
    { id: 'morag', at: 4200, name: 'Morag’s tail', line: 'Nessie’s cousin. There, and gone. You’ll never prove it.',
      art: `<path d="M-30,6Q-26,-13 -14,-13T2,6Z" fill="#8f74c4"/><path d="M-20,6Q-16,-13 -14,-13Q-3,-11 2,6Z" fill="#7159a8"/><path d="M9,6Q9,-20 18,-30L23,-27Q17,-14 21,6Z" fill="#8f74c4"/><path d="M19,-28Q8,-34 5,-44Q16,-46 21,-36Q24,-47 35,-45Q34,-32 23,-26Z" fill="#a98fd8"/><path d="M21,-36Q24,-47 35,-45Q34,-32 23,-26Z" fill="#7159a8"/><path d="M-24,-1a2,2 0 1 0 .1,0M-14,-6a2,2 0 1 0 .1,0" fill="#c5b2ea"/>` },
    { id: 'bucket', at: 9800, name: 'A bucket and spade', line: 'The tide’s been in at the silver sands. Finders keepers.',
      art: `<g transform="rotate(10)"><path d="M5,-24V-46" stroke="#e8a93a" stroke-width="3" stroke-linecap="round"/><path d="M0,-47h10" stroke="#e8a93a" stroke-width="4" stroke-linecap="round"/><path d="M-19,-27H19L13,5H-13Z" fill="#e0483d"/><path d="M8,-27H19L13,5H5Z" fill="#b93329"/><path d="M-21,-31H21V-25H-21Z" fill="#f56e5c"/><path d="M-17,-31Q-10,-38 0,-36T17,-31Z" fill="#f1dcae"/><path d="M-6,-14l2.400,-5l2.400,5l5.200,.6l-3.900,3.600l1,5.200l-4.700,-2.600l-4.700,2.600l1,-5.200l-3.900,-3.600Z" fill="#ffd95c"/></g>` },
    { id: 'eagle', at: 16_500, air: true, name: 'A sea eagle', line: 'Wings like a barn door. Teddy, stay down.',
      art: `<path d="M-2,-20Q-14,-38 -34,-37Q-31,-34 -33,-31L-29,-30L-30,-26L-25,-26L-25,-22L-19,-23Q-12,-17 -4,-13Z" fill="#6f4d31"/><path d="M2,-20Q14,-38 34,-37Q31,-34 33,-31L29,-30L30,-26L25,-26L25,-22L19,-23Q12,-17 4,-13Z" fill="#5b3e27"/><path d="M-7,-5L-9,5H9L7,-5Z" fill="#fff"/><ellipse cx="0" cy="-13" rx="6.500" ry="11" fill="#7b5638"/><circle cx="0" cy="-24" r="6" fill="#d9bf98"/><path d="M-2.500,-23.500L0,-17.500L2.500,-23.500Z" fill="#f2b233"/>${eye(-2.6, -25.6, 1)}${eye(2.6, -25.6, 1)}` },
  ],
  tay: [
    { id: 'beaver', at: 3700, name: 'A beaver', line: 'Building a home on no sleep. One of us.',
      art: `<path d="M16,-3Q32,-14 35,-6Q32,2 18,3Z" fill="#4c3626"/><path d="M20,-3l11,-5M21,0l12,-4" stroke="#6d5140" stroke-width="1"/><path d="M-26,5Q-26,-18 -8,-19Q14,-17 20,5Z" fill="#7b5137"/><path d="M-27,-4Q-27,-19 -14,-20Q-3,-18 -4,-6Q-10,2 -20,1Q-27,1 -27,-4Z" fill="#8f6143"/><ellipse cx="-26" cy="-9" rx="2.600" ry="2" fill="#2a1c14"/>${eye(-19, -13.5, 1.5)}<circle cx="-7" cy="-18.500" r="3" fill="#6a4530"/><path d="M-26,-4h5v5h-5Z" fill="#fff7dc"/><path d="M-23.500,-4v5" stroke="#d8c79c" stroke-width=".8"/><path d="M-36,-1L-12,-5" stroke="#a87c4c" stroke-width="3" stroke-linecap="round"/><path d="M-34,-2l-3,-6l4,3Z" fill="#7fae4c"/>` },
    { id: 'crannogman', at: 12_100, name: 'A man from the crannog', line: 'Says you’re 2,500 years late for your tea.',
      art: `<path d="M-6,-6Q-8,-24 2,-25Q12,-24 11,-6Z" fill="#a8763e"/><path d="M-6,-14h17" stroke="#6b4522" stroke-width="2.600"/><circle cx="2" cy="-32" r="7.500" fill="#e7b78f"/><path d="M-6,-32Q-9,-42 2,-42T11,-28Q8,-34 1,-36Q-4,-36 -6,-32Z" fill="#6b3f22"/><path d="M-5.600,-30Q-6,-20 1,-20Q8,-21 9,-30Q5,-27 1,-28Q-3,-27 -5.600,-30Z" fill="#6b3f22"/>${eye(-2, -33, 1.1)}<path d="M-19,-33L-10,3" stroke="#d9b27a" stroke-width="2.600" stroke-linecap="round"/><path d="M-13,-3l6,-1l3,10h-6Z" fill="#d9b27a"/><path d="M6,-21Q-6,-20 -16,-21" fill="none" stroke="#e7b78f" stroke-width="4" stroke-linecap="round"/><path d="M-32,-9Q0,-3 32,-9L26,6H-26Z" fill="#7a4f2c"/><path d="M-32,-9Q0,-3 32,-9" fill="none" stroke="#a06e40" stroke-width="2.400"/>` },
    { id: 'curling', at: 19_400, name: 'A runaway curling stone', line: 'February. Somebody didn’t sweep.',
      art: `<path d="M-31,-4L-22,-10L20,-11L32,-5L26,5H-25Z" fill="#e3f3f8"/><path d="M-31,-4L32,-5L26,5H-25Z" fill="#b5d9e6"/><ellipse cx="0" cy="-15" rx="19" ry="8.500" fill="#7f8b92"/><path d="M-19,-18Q-19,-26 0,-26T19,-18Q19,-13 0,-13T-19,-18Z" fill="#9ba7ad"/><path d="M-19,-16.500Q0,-10.500 19,-16.500" fill="none" stroke="#d8dee0" stroke-width="1.800"/><path d="M-5,-25V-33H11" fill="none" stroke="#d4402f" stroke-width="4.600" stroke-linecap="round" stroke-linejoin="round"/>` },
  ],
  shin: [
    { id: 'coo', at: 5200, name: 'A Highland cow', line: 'Swimming. Can’t see a thing, isn’t bothered.',
      art: `<path d="M-16,6Q-20,-20 0,-22T18,6Z" fill="#b5602a"/><path d="M-10,-24Q-24,-22 -29,-37M12,-24Q26,-22 31,-37" fill="none" stroke="#efe0c0" stroke-width="4.400" stroke-linecap="round"/><path d="M-14,-22l-11,1l7,7ZM16,-22l11,1l-7,7Z" fill="#a3521f"/><path d="M-13,-22Q-13,-33 1,-33T15,-22L12,-3Q1,4 -10,-3Z" fill="#cc7434"/><path d="M-14,-24Q-11,-36 1,-36T16,-24Q14,-13 11,-14Q10,-18 8,-12Q5,-17 3,-10Q0,-17 -3,-11Q-5,-17 -8,-12Q-11,-16 -12,-14Z" fill="#e2924c"/><path d="M-8,-9Q1,-13 10,-9Q12,0 1,1T-8,-9Z" fill="#f0c49c"/><circle cx="-3" cy="-5.500" r="1.500" fill="#7a4326"/><circle cx="5" cy="-5.500" r="1.500" fill="#7a4326"/>` },
    { id: 'diver', at: 14_600, name: 'A black-throated diver', line: 'Best dressed on the loch by a mile.',
      art: `<path d="M-14,5Q-20,-10 -2,-14Q18,-15 31,-7Q26,5 12,6Z" fill="#23282c"/><path d="M-16,5Q-19,-7 -9,-10Q-3,0 6,6Z" fill="#fff"/><g fill="#fff"><path d="M4,-12h3v3H4ZM10,-12h3v3h-3ZM16,-11h3v3h-3ZM7,-8h3v3H7ZM13,-8h3v3h-3ZM19,-7h3v3h-3Z"/></g><path d="M-16,-4Q-19,-20 -15,-31L-5,-30Q-9,-18 -4,-8Z" fill="#1b1f22"/><path d="M-9,-26Q-10,-16 -5,-9" fill="none" stroke="#fff" stroke-width="1.600"/><path d="M-18,-31Q-17,-39 -10,-39T-3,-31Q-5,-26 -11,-26T-18,-31Z" fill="#a4aeb4"/><path d="M-17,-34L-32,-31L-17,-29.500Z" fill="#1b1f22"/><circle cx="-12.500" cy="-33.500" r="1.700" fill="#c8402f"/>` },
    { id: 'sheep', at: 22_300, name: 'A sheep on a paddleboard', line: 'We didn’t ask either.',
      art: `<g transform="translate(0,-4)"><path d="M-33,-3Q0,1 33,-3Q28,5 0,5T-33,-3Z" fill="#2fa3a8"/><path d="M-33,-3Q0,1 33,-3" fill="none" stroke="#fff" stroke-width="1.800"/><path d="M-9,-2V-12M-3,-1V-12M8,-1V-12M13,-2V-12" stroke="#2d2a2a" stroke-width="3" stroke-linecap="round"/><g fill="#fbf7ec"><circle cx="-10" cy="-19" r="8"/><circle cx="0" cy="-23" r="9"/><circle cx="11" cy="-20" r="8"/><circle cx="4" cy="-15" r="9"/><circle cx="-6" cy="-14" r="7"/></g><path d="M-23,-27Q-22,-34 -15,-33T-10,-25Q-11,-17 -17,-17T-23,-27Z" fill="#2d2a2a"/><path d="M-11,-28l7,2l-6,4Z" fill="#2d2a2a"/><circle cx="-18" cy="-27" r="1.700" fill="#fff"/>${eye(-18.4, -27, 0.8)}<circle cx="-12" cy="-33" r="4.500" fill="#fbf7ec"/><path d="M21,-39L17,3" stroke="#e9c48c" stroke-width="2.400" stroke-linecap="round"/><path d="M14.500,-2h5l-1,8h-5Z" fill="#f07f2e"/><path d="M10,-20L19,-22" stroke="#2d2a2a" stroke-width="3" stroke-linecap="round"/></g>` },
  ],
  shiel: [
    { id: 'broom', at: 6100, air: true, name: 'A flying broomstick', line: 'Must have come off the back of the train.',
      art: `<g transform="translate(0,-16) rotate(-14)"><path d="M-32,0H12" stroke="#8a5a32" stroke-width="3.600" stroke-linecap="round"/><path d="M9,-4H15V4H9Z" fill="#d9b23a"/><path d="M15,-4Q26,-11 35,-9L31,-5L36,-3L31,0L36,3L31,5L35,9Q26,10 15,4Z" fill="#c98f45"/><path d="M16,0H31M17,-2.500L30,-6M17,2.500L30,6" stroke="#8a5a32" stroke-width="1"/></g><g fill="#ffe58a"><path d="M36,-34l1.300,3.700l3.700,1.300l-3.700,1.300l-1.300,3.700l-1.300,-3.700l-3.700,-1.300l3.700,-1.300Z" transform="translate(-9,2)"/><path d="M36,-34l1,2.600l2.600,1l-2.600,1l-1,2.600l-1,-2.600l-2.600,-1l2.600,-1Z" transform="translate(-24,-4)"/></g>` },
    { id: 'marten', at: 13_900, name: 'A pine marten in a barrel', line: 'Living his best life. Don’t make eye contact.',
      art: `<path d="M-14,-16Q-15,-34 -2,-35T11,-16Z" fill="#6b4129"/><path d="M-9,-14Q-10,-24 -2,-24T6,-14Z" fill="#f4dba6"/><circle cx="-2" cy="-34" r="9" fill="#7b4d31"/><path d="M-11,-38a4,4.600 0 0 1 5,-5ZM7,-38a4,4.600 0 0 0 -5,-5Z" fill="#e8cf9e"/><ellipse cx="-2" cy="-30.500" rx="4.200" ry="3.200" fill="#a8764f"/><ellipse cx="-2" cy="-32" rx="1.700" ry="1.300" fill="#1d1712"/>${eye(-6, -35, 1.4)}${eye(2, -35, 1.4)}<path d="M-22,-17H18Q23,-5 19,7H-23Q-27,-5 -22,-17Z" fill="#a8713e"/><path d="M-24,-11Q-2,-8 20,-11M-25,-1Q-2,2 21,-1" fill="none" stroke="#5a5f63" stroke-width="3"/><path d="M-12,-17Q-15,-5 -12,7M8,-17Q11,-5 8,7" fill="none" stroke="#7d5028" stroke-width="1.300"/><path d="M-9,-17v4M4,-17v4" stroke="#6b4129" stroke-width="4.600" stroke-linecap="round"/>` },
    { id: 'bonnet', at: 24_200, name: 'A blue bonnet', line: 'White cockade and all. Missing since 1745.',
      art: `<path d="M-27,-7Q-30,-21 -8,-24Q18,-27 28,-13Q30,-4 14,-3H-16Q-25,-2 -27,-7Z" fill="#2c4f95"/><path d="M-8,-24Q18,-27 28,-13Q30,-4 14,-3Q18,-14 -8,-24Z" fill="#213d76"/><path d="M-18,-5Q0,-9 17,-5L16,4H-17Z" fill="#1a2f5c"/><circle cx="1" cy="-25" r="3.600" fill="#c8402f"/><g transform="translate(-14,-9)" fill="#fff"><circle cx="0" cy="-5" r="3.800"/><circle cx="4.800" cy="-1.500" r="3.800"/><circle cx="3" cy="4" r="3.800"/><circle cx="-3" cy="4" r="3.800"/><circle cx="-4.800" cy="-1.500" r="3.800"/><circle cx="0" cy="0" r="2.600" fill="#e3e6ea"/></g>` },
  ],
  lomond: [
    { id: 'wallaby', at: 7400, name: 'A wallaby in a rubber ring', line: 'From the island. We told you they were real.',
      art: `<path d="M-10,-6Q-12,-24 -1,-25T11,-6Z" fill="#9a6a45"/><path d="M-5,-6Q-6,-18 0,-18T6,-6Z" fill="#e3c39b"/><path d="M-4,-36Q-9,-50 -4,-52Q1,-48 0,-37ZM3,-37Q4,-50 9,-51Q12,-45 7,-35Z" fill="#8a5b39"/><path d="M-15,-29Q-13,-38 0,-38Q9,-37 8,-29Q7,-23 -2,-23Q-10,-22 -14,-25Q-17,-26 -15,-29Z" fill="#a8754c"/><ellipse cx="-14.500" cy="-28.500" rx="2" ry="1.600" fill="#1d1712"/>${eye(-4, -32, 1.5)}<path d="M-28,-5a28,9 0 1 0 56,0a28,9 0 1 0 -56,0" fill="#fff"/><path d="M-28,-5a28,9 0 0 0 8,6.300l6,-5.300a14,4 0 0 1 -5,-1ZM-5,3.900a28,9 0 0 0 11,0l-1.500,-6.900h-8ZM28,-5a28,9 0 0 1 -8,6.300l-6,-5.300a14,4 0 0 0 5,-1Z" fill="#e0483d"/><path d="M-8,-17Q-15,-14 -14,-8M9,-17Q15,-14 14,-8" fill="none" stroke="#8a5b39" stroke-width="3.800" stroke-linecap="round"/>` },
    { id: 'pipes', at: 18_800, name: 'A set of bagpipes', line: 'Still playing. Nobody’s sure how to stop them.',
      art: `<path d="M-6,-14L-19,-46M3,-15L-1,-50M11,-14L17,-46" stroke="#2a2422" stroke-width="3.600" stroke-linecap="round"/><path d="M-17.500,-42l-3,-8M-1,-46v-6M16.300,-42l2,-8" stroke="#f2ead6" stroke-width="5" stroke-linecap="round"/><path d="M-14.500,-34l1.400,3.500M-.2,-36v4M14,-34l-.7,4" stroke="#f2ead6" stroke-width="4.600"/><path d="M-26,-5Q-24,-20 -4,-19Q20,-20 26,-7Q24,7 0,7T-26,-5Z" fill="#b33a34"/><path d="M-18,-15V5M-6,-19V7M6,-19V7M17,-15V5M-26,-7H26M-24,1H24" stroke="#23704f" stroke-width="2.600" opacity=".75"/><path d="M-12,-18V6M0,-19V7M12,-18V6M-25,-3H26" stroke="#f4c84a" stroke-width="1"/><path d="M-24,-9L-34,-19" stroke="#2a2422" stroke-width="3" stroke-linecap="round"/><g fill="#fff"><path d="M26,-33v-9l7,-2v9a2.600,2.200 0 1 1 -1.600,-2v-4.600l-3.800,1v6.600a2.600,2.200 0 1 1 -1.600,-2Z"/></g>` },
    { id: 'pedalo', at: 30_500, name: 'A swan pedalo', line: 'Number 7. Your time’s been up since August.',
      art: `<path d="M-24,-12Q-12,-3 6,-13Q22,-25 33,-13Q31,6 8,7H-14Q-25,2 -24,-12Z" fill="#fff"/><path d="M4,-11Q20,-22 32,-12Q26,2 10,0Q3,-4 4,-11Z" fill="#dfe8ec"/><path d="M-20,-9Q-28,-22 -17,-33Q-9,-41 -17,-46" fill="none" stroke="#fff" stroke-width="7.400" stroke-linecap="round"/><path d="M-19,-49.500L-31,-43L-18,-41.500Z" fill="#f07f2e"/>${eye(-16.5, -46.5, 1.5)}<path d="M-6,-11Q-5,-24 4,-24H9V-12Z" fill="#e0483d"/><circle cx="-10" cy="-1" r="6" fill="#2c5fa8"/><path d="M-12.500,-4h5l-3.500,7" fill="none" stroke="#fff" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round"/>` },
  ],
  awe: [
    { id: 'haggis', at: 8600, name: 'A wild haggis', line: 'Left legs shorter than the right. Swims in circles.',
      art: `<path d="M-23,2Q-27,-24 -2,-27Q25,-26 26,-3Q26,7 14,8H-12Q-22,8 -23,2Z" fill="#7a4f33"/><path d="M-20,-13l-5,-3M-14,-21l-4,-5M-5,-26l-1,-6M5,-27l2,-6M14,-23l5,-5M21,-15l6,-3M25,-6l6,0" stroke="#5e3a24" stroke-width="3" stroke-linecap="round"/><path d="M-4,-15q4,4 8,0M6,-8q4,4 8,0M-2,-4q3,3 6,0M12,-17q3,3 6,0" fill="none" stroke="#5e3a24" stroke-width="1.600" stroke-linecap="round"/><ellipse cx="-19" cy="-7" rx="7" ry="5.500" fill="#d59a78"/><circle cx="-21.500" cy="-7.500" r="1.200" fill="#5e2f22"/><circle cx="-17.500" cy="-7.500" r="1.200" fill="#5e2f22"/><circle cx="-14" cy="-16" r="3.300" fill="#fff"/>${eye(-15, -16, 1.6)}<circle cx="-6" cy="-17" r="3.300" fill="#fff"/>${eye(-7, -17, 1.6)}` },
    { id: 'osprey', at: 21_300, air: true, name: 'An osprey', line: 'Couldn’t be bothered fishing. Got a fish supper.',
      art: `<path d="M-3,-22Q-14,-42 -35,-32Q-31,-30 -32,-27L-26,-27L-26,-23L-19,-24Q-11,-18 -5,-14Z" fill="#54402f"/><path d="M3,-22Q14,-42 35,-32Q31,-30 32,-27L26,-27L26,-23L19,-24Q11,-18 5,-14Z" fill="#433226"/><path d="M-5,-20Q-14,-32 -24,-30Q-16,-25 -6,-16ZM5,-20Q14,-32 24,-30Q16,-25 6,-16Z" fill="#efe7d8"/><ellipse cx="0" cy="-16" rx="6" ry="10" fill="#fbf7ee"/><circle cx="0" cy="-27" r="6" fill="#fbf7ee"/><path d="M-6,-28.500L-2,-26.500M6,-28.500L2,-26.500" stroke="#433226" stroke-width="2.800" stroke-linecap="round"/><path d="M-2,-25L0,-20L2,-25Z" fill="#2a2422"/><path d="M-3,-7v5M3,-7v5" stroke="#d9a53a" stroke-width="2"/><path d="M-15,-3L12,-6L17,5L-12,8Z" fill="#f4f1e6"/><path d="M-10,0l18,-2M-9,3l20,-2" stroke="#b9b4a4" stroke-width="1"/><path d="M12,-6l5,-5M14,-3l7,-3M9,-6l3,-6" stroke="#f0bb4a" stroke-width="2.800" stroke-linecap="round"/><path d="M-15,-3l-8,-3l3,10l8,4Z" fill="#dd9a4a"/>` },
    { id: 'ghost', at: 34_700, name: 'The ghost of Kilchurn', line: 'Up all night, wailing. You’ll know the type.',
      art: `<path d="M-15,-5Q-17,-41 0,-42T15,-5L10,-9L5,-4L0,-9L-5,-4L-10,-9Z" fill="#fff" opacity=".94"/><path d="M6,-40Q15,-32 15,-5L10,-9L5,-4Q9,-22 6,-40Z" fill="#cfdde6"/><ellipse cx="-5.500" cy="-29" rx="2.300" ry="3.300" fill="#2b3440"/><ellipse cx="3.500" cy="-29" rx="2.300" ry="3.300" fill="#2b3440"/><ellipse cx="-1" cy="-20.500" rx="3.400" ry="4.400" fill="#2b3440"/><path d="M-13,-24Q-22,-26 -23,-34" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/><path d="M14,-20Q21,-17 23,-9" fill="none" stroke="#cfdde6" stroke-width="5" stroke-linecap="round"/><path d="M-28,-9Q0,-3 30,-10L24,6H-22Z" fill="#53453f"/><path d="M-28,-9Q0,-3 30,-10" fill="none" stroke="#8a7468" stroke-width="2.600" stroke-linecap="round"/>` },
  ],
  ness: [
    { id: 'sub', at: 5900, name: 'Some monster hunters', line: 'Been at it for years. Looking the wrong way.',
      art: `<path d="M-2,-24V-41H-12" fill="none" stroke="#d99b1c" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="-13" cy="-41" r="3.600" fill="#2b5a78"/><path d="M-10,-17V-26H11V-17Z" fill="#e8ab28"/><path d="M-30,-4Q-29,-18 -12,-18H14Q29,-17 31,-4Q29,8 14,9H-12Q-29,8 -30,-4Z" fill="#ffc93d"/><path d="M-30,-2H31Q29,8 14,9H-12Q-29,8 -30,-2Z" fill="#e8ab28"/><g fill="#2b5a78" stroke="#a8751a" stroke-width="2"><circle cx="-15" cy="-8" r="5"/><circle cx="1" cy="-8" r="5"/><circle cx="17" cy="-8" r="5"/></g><circle cx="-15.500" cy="-7" r="3" fill="#f0c3a0"/>${eye(-17, -7.500, 0.8)}<circle cx=".5" cy="-7" r="3" fill="#eab892"/>${eye(-1, -7.500, 0.8)}` },
    { id: 'wean', at: 17_200, name: 'Nessie’s wean', line: 'Wide awake at this hour. Course she is.',
      art: `<path d="M-6,8Q-4,-10 -8,-17L6,-24Q15,-8 13,8Z" fill="#6cbf88"/><path d="M6,-24Q15,-8 13,8H6Q8,-8 0,-20Z" fill="#4f9d6b"/><path d="M-23,-27Q-23,-42 -7,-42T10,-28Q9,-17 -6,-16T-23,-27Z" fill="#7fd09b"/><path d="M-9,-42q-2,-7 3,-8M-3,-42q1,-6 6,-5" fill="none" stroke="#4f9d6b" stroke-width="2.600" stroke-linecap="round"/><circle cx="-13" cy="-31" r="4.800" fill="#fff"/>${eye(-13.6, -30.6, 2.7)}<circle cx="-14.600" cy="-32" r="1" fill="#fff"/><circle cx="0" cy="-32" r="4.800" fill="#fff"/>${eye(-0.6, -31.6, 2.7)}<circle cx="-1.600" cy="-33" r="1" fill="#fff"/><circle cx="-10" cy="-21.500" r="4.600" fill="#f7a6bd"/><circle cx="-10" cy="-21.500" r="2.200" fill="#fff"/><path d="M15,8Q17,-9 24,-9T33,8Z" fill="#6cbf88"/><path d="M24,-9Q31,-7 33,8H27Q28,-3 24,-9Z" fill="#4f9d6b"/>` },
    { id: 'porridge', at: 31_800, name: 'A bowl of porridge', line: 'Still warm. She can’t be far.',
      art: `<path d="M12,-18L27,-41" stroke="#b7c0c4" stroke-width="3.400" stroke-linecap="round"/><path d="M-25,-15H25Q24,7 6,8H-6Q-24,7 -25,-15Z" fill="#2f5f9e"/><path d="M8,-15H25Q24,7 6,8H0Q12,2 8,-15Z" fill="#244d84"/><path d="M-22,-6l5,5l5,-5l5,5l5,-5l5,5l5,-5l5,5l5,-5" fill="none" stroke="#fff" stroke-width="2"/><ellipse cx="0" cy="-15" rx="25" ry="6.500" fill="#f1e4c8"/><ellipse cx="0" cy="-15" rx="21" ry="4.600" fill="#e2cfa6"/><path d="M-10,-16q4,-3 8,0t8,0" fill="none" stroke="#c9862f" stroke-width="2" stroke-linecap="round"/>${steam(-6, -24)}` },
  ],
};

/** Every find in order, with how far along the whole 240 km it is. */
export const FINDS = LOCHS.flatMap((loch, index) =>
  BY_LOCH[loch.id].map((f) => ({ ...f, loch: index, metres: lochStart(index) + f.at })));

/** The practice weeks have one of their own, so nothing real gets spoiled. */
export const PRACTICE_FINDS = [{ ...DUCK, loch: 0, metres: DUCK.at }];

export const findsOn = (today) => (today < START ? PRACTICE_FINDS : FINDS);

/** The next thing to spot after `from`, if the boat gets as far as `to`. */
export function nextFind(today, from, to) {
  return findsOn(today).find((f) => f.metres > from && f.metres <= to) ?? null;
}

/** What's been spotted so far, worked out from the log: find id -> its date and entry. */
export function spotted({ list, worth }, today) {
  const seen = new Map();
  const waiting = [...findsOn(today)];
  let total = 0;
  for (const e of list) {
    total += worth.get(e.id);
    while (waiting.length && waiting[0].metres <= total) seen.set(waiting.shift().id, { date: e.date, entry: e.id });
  }
  return seen;
}

/** A find on its own patch of water, for the loch's page. */
export function findPicture(find, { sky, water }) {
  const id = `f-${find.id}`;
  return `<svg viewBox="-42 -58 84 76" aria-hidden="true"><rect x="-42" y="-58" width="84" height="76" fill="${sky}"/>${find.air ? '' : `<clipPath id="${id}"><rect x="-60" y="-70" width="120" height="71"/></clipPath>`}<rect x="-42" y="0" width="84" height="18" fill="${water}"/><g ${find.air ? 'transform="translate(0,-6)"' : `clip-path="url(#${id})"`}>${find.art}</g>${find.air ? '' : '<path d="M-34,1.500q8.500,-3 17,0t17,0t17,0t17,0" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.800" stroke-linecap="round"/>'}</svg>`;
}

/* ---------- what comes aboard ---------- */

/** One for each loch finished, in order. Drawn in the boat's own space; see scene.js. */
export const CARGO = [
  { name: 'a flask of tea', layer: 'back', art: `<path d="M47,-20V-37H57V-21Z" fill="#b8402f"/><path d="M47,-33H57M47,-27H57M52,-37V-20" stroke="#23704f" stroke-width="1.600"/><path d="M48.500,-42H55.500V-37H48.500Z" fill="#d9dfe2"/>` },
  { name: 'a lantern', layer: 'back', art: `<path d="M-69,-33H-79V-30" fill="none" stroke="#6b4a31" stroke-width="1.600"/><circle class="glow" cx="-79" cy="-23" r="10" fill="#ffe08a" opacity=".35"/><path d="M-82.500,-29H-75.500V-18H-82.500Z" fill="#ffd977"/><path d="M-84,-31H-74V-28.500H-84ZM-84,-18.500H-74V-16H-84Z" fill="#2b3a44"/><path d="M-79,-29V-18" stroke="#2b3a44"/>` },
  { name: 'a bucket and spade', layer: 'back', art: `<path d="M66,-28L70,-49" stroke="#ffd23d" stroke-width="2.200" stroke-linecap="round"/><path d="M67,-50l6,1" stroke="#ffd23d" stroke-width="3" stroke-linecap="round"/><path d="M58,-34H71L69,-21H60Z" fill="#3aa3c4"/><path d="M57.500,-35.500H71.500V-32.500H57.500Z" fill="#8fd6ea"/>` },
  { name: 'a tartan blanket', layer: 'side', art: `<path d="M-63,-17.500Q-52,-15.400 -40,-15L-41,-1.500Q-52,-2 -60,-4Z" fill="#23704f"/><path d="M-61.500,-12.500Q-51,-10.500 -40.500,-10M-60.500,-7.500Q-51,-5.800 -41,-5.400M-56,-16.500L-54,-3M-48,-15.600L-48,-2" fill="none" stroke="#f0c94b" stroke-width="1.100"/><path d="M-60,-16.900L-57.800,-3.600M-52,-15.900L-51,-2.400M-44,-15.200L-44.600,-1.800" fill="none" stroke="#17324f" stroke-width="1.600"/><path d="M-60,-4l0,2.600M-56,-3.200v2.600M-52,-2.400v2.600M-48,-2v2.600M-44,-1.700v2.600" stroke="#f5ead0" stroke-width="1.200"/>` },
  { name: 'one very keen salmon', layer: 'back', art: `<g class="flap"><path d="M75,-24Q70,-36 74,-43L66,-50Q74,-51 77,-47Q82,-53 88,-50L80,-42Q82,-34 82,-26Z" fill="#e58f76"/><path d="M79,-26Q80,-36 77,-44L80,-42Q82,-34 82,-26Z" fill="#8c9aa5"/></g>` },
  { name: 'a train bell', layer: 'back', art: `<path d="M79,-27V-37M79,-37H91V-34" fill="none" stroke="#5a4636" stroke-width="2"/><path d="M86,-23Q88,-26 88,-31Q88.500,-34 91,-34T94,-31Q94,-26 96,-23Z" fill="#f0bb3a"/><circle cx="91" cy="-21.600" r="1.700" fill="#8a5f16"/>` },
  { name: 'a fiddle', layer: 'behind', art: `<g transform="translate(60,-40) rotate(9)"><path d="M0,-6V-25" stroke="#3a2418" stroke-width="2.400"/><path d="M-2,-26h4" stroke="#3a2418" stroke-width="3" stroke-linecap="round"/><path d="M0,-9Q6,-9 5,-3Q3,0 6,4Q7,12 0,12T-6,4Q-3,0 -5,-3Q-6,-9 0,-9Z" fill="#b5652c"/><path d="M0,-22V9" stroke="#f4e2bd" stroke-width=".9"/></g>` },
  { name: 'Kilchurn’s bunting', layer: 'side', art: (() => {
    const cols = ['#f4c84a', '#ffffff', '#3aa3c4', '#f07f6a', '#7fd09b'];
    let out = '';
    for (let i = 0; i < 13; i++) {
      const x = -36 + i * 9; // follows the gunwale
      const y = (v) => -19 + 0.0615 * (v + 73) + (((v + 73) / 158) ** 2) * -18.7 + 1.5;
      out += `<path d="M${x},${(y(x)).toFixed(1)}L${x + 7},${(y(x + 7)).toFixed(1)}L${x + 3.5},${(y(x + 3.5) + 6.5).toFixed(1)}Z" fill="${cols[i % 5]}"/>`;
    }
    return out;
  })() },
  { name: 'a tammy for Teddy', layer: 'teddy', art: `<path d="M-7.500,-11Q-7,-16.500 0,-16.500T7.500,-11Q0,-8.600 -7.500,-11Z" fill="#b8402f"/><path d="M-6,-11.200Q0,-9.400 6,-11.200V-9.400Q0,-7.600 -6,-9.400Z" fill="#1d3d66"/><circle cx="0" cy="-17" r="1.900" fill="#f0c94b"/>` },
];
