import { PAD, renderNail } from './render.js';

// Nail shapes, designs and the hand they sit on. Every nail lives in a box 100 wide and L tall:
// y = 0 is the free edge, y = L is the cuticle.
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const hex = (c, fallback) => (/^#[0-9a-f]{6}$/i.test(c || '') ? c : fallback);

// A second color that shows up on the first.
export const contrast = (c) => (parseInt(c.slice(1, 3), 16) + parseInt(c.slice(3, 5), 16) + parseInt(c.slice(5, 7), 16) > 600 ? '#B80F33' : '#FFFFFF');

export const SHAPES = { round: 'Round', square: 'Square', almond: 'Almond', coffin: 'Coffin', stiletto: 'Stiletto' };
export const LENGTH_UNITS = { short: 122, medium: 150, long: 185, xl: 220 };

export const POLISHES = [
  ['Milk', '#F7F1E8'], ['Bare', '#EBCDBE'], ['Ballet', '#F4C6CF'], ['Peony', '#EE86A2'],
  ['Hot pink', '#E63B7A'], ['Cherry', '#B80F33'], ['Oxblood', '#551022'], ['Tangerine', '#F2703A'],
  ['Apricot', '#F8B68A'], ['Butter', '#F7E08D'], ['Marigold', '#E9A624'], ['Gold', '#BF9550'],
  ['Matcha', '#B5C98A'], ['Emerald', '#0F6B50'], ['Olive', '#666B34'], ['Mint', '#BCE5D3'],
  ['Sky', '#A9D2EF'], ['Cobalt', '#2450C8'], ['Midnight', '#17203F'], ['Lilac', '#CDB8EC'],
  ['Grape', '#6B3A92'], ['Espresso', '#4A2C20'], ['Silver', '#C4C9D1'], ['Ink', '#17151A'],
].map(([name, value]) => ({ name, value }));

const shadeOf = (c, k) => `rgb(${[1, 3, 5].map((i) => { const n = parseInt(c.slice(i, i + 2), 16); return Math.round(k < 0 ? n * (1 + k) : n + (255 - n) * k); }).join()})`;
const fill = (g, color, d) => { g.fillStyle = color; g.fill(new Path2D(d)); };
const line = (g, color, width, d) => { g.strokeStyle = color; g.lineWidth = width; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(d)); };
const ball = (g, x, y, r, c) => {
  const s = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  s.addColorStop(0, shadeOf(c, 0.4)); s.addColorStop(0.35, c); s.addColorStop(1, shadeOf(c, -0.45));
  g.fillStyle = s; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
};
// Repeats a motif down the nail so it suits any length. Each nail (seed) is placed a little differently.
const scatter = (g, L, seed, points, draw) => {
  for (let row = -1; row * 92 < L; row++) points.forEach(([x, y, s, r], i) => {
    const jit = ((seed * 37 + row * 17 + i * 29) % 11) - 5;
    g.save();
    g.translate(x + jit, y + row * 92 + seed * 14);
    g.rotate((((r || 0) + jit * 4) * Math.PI) / 180);
    g.scale(s, s);
    draw(i + row);
    g.restore();
  });
};
const HEART = 'M0 12C-20-2-11-16 0-7 11-16 20-2 0 12Z';
const STAR = 'M0-14 3.6-4.5 13.5-4.3 5.7 2 8.4 11.6 0 6-8.4 11.6-5.7 2-13.5-4.3-3.6-4.5Z';

// price and minutes are per nail. `two` marks designs that use the art color.
// draw(g, a, b, L, seed) paints the art flat on a canvas; js/render.js adds shape, light and shine.
// Marble, tortoiseshell, cat eye and glitter are computed per pixel in js/render.js instead.
export const DESIGNS = {
  solid: { name: 'Solid', price: 0, minutes: 0 },
  french: { name: 'French tip', price: 2, minutes: 2, two: 1, draw: (g, a, b, L) => fill(g, b, `M-5-5H105V${L * 0.27 + 17}Q50 ${L * 0.27 - 23}-5 ${L * 0.27 + 17}Z`) },
  ombre: { name: 'Ombré', price: 3, minutes: 3, two: 1, draw: (g, a, b, L) => { const s = g.createLinearGradient(0, 0, 0, L); s.addColorStop(0.1, b); s.addColorStop(0.85, a); g.fillStyle = s; g.fillRect(0, 0, 100, L); } },
  aura: { name: 'Aura', price: 4, minutes: 4, two: 1, draw: (g, a, b, L) => { g.save(); g.translate(50, L * 0.5); g.scale(1, L / 105); const s = g.createRadialGradient(0, 0, 2, 0, 0, 47); s.addColorStop(0, b); s.addColorStop(0.35, `${b}d8`); s.addColorStop(0.7, `${b}55`); s.addColorStop(1, `${b}00`); g.fillStyle = s; g.fillRect(-60, -60, 120, 120); g.restore(); } },
  cateye: { name: 'Cat eye', price: 4, minutes: 4, two: 1 },
  glitterfade: { name: 'Glitter fade', price: 3, minutes: 3, two: 1 },
  marble: { name: 'Marble', price: 5, minutes: 6, two: 1 },
  swirl: { name: 'Swirls', price: 5, minutes: 6, two: 1, draw: (g, a, b, L, s) => { g.save(); if (s % 2) { g.translate(100, 0); g.scale(-1, 1); } fill(g, b, `M12-8C-22 ${L * 0.24} 86 ${L * 0.31} 53 ${L * 0.55}S-2 ${L * 0.8} 30 ${L + 8}H42C18 ${L * 0.84} 50 ${L * 0.75} 67 ${L * 0.55}S14 ${L * 0.22} 32-8Z`); line(g, b, 4, `M50-8C24 ${L * 0.2} 122 ${L * 0.32} 84 ${L * 0.6}S40 ${L * 0.84} 66 ${L + 8}`); line(g, shadeOf(b, -0.3), 2, `M62-8C38 ${L * 0.18} 132 ${L * 0.34} 94 ${L * 0.6}S52 ${L * 0.86} 78 ${L + 8}`); g.restore(); } },
  dots: { name: 'Dots', price: 3, minutes: 3, two: 1, draw: (g, a, b, L) => { g.fillStyle = b; for (let y = 10, k = 0; y < L; y += 21, k++) for (let x = k % 2 ? 6 : 21; x < 104; x += 29) { g.beginPath(); g.arc(x, y, 5.6 + ((x * 7 + y * 3) % 5) * 0.16, 0, 7); g.fill(); } } },
  checker: { name: 'Checker', price: 4, minutes: 5, two: 1, draw: (g, a, b, L) => { g.fillStyle = b; for (let r = 0; r * 25 < L; r++) for (let c = r % 2; c < 4; c += 2) g.fillRect(c * 25, r * 25, 25, 25); } },
  gingham: { name: 'Gingham', price: 5, minutes: 6, two: 1, draw: (g, a, b, L) => { g.fillStyle = b; g.globalAlpha = 0.52; for (let x = 8; x < 100; x += 34) g.fillRect(x, 0, 17, L); for (let y = 6; y < L; y += 34) g.fillRect(0, y, 100, 17); g.globalAlpha = 1; } },
  daisy: { name: 'Daisies', price: 5, minutes: 6, two: 1, draw: (g, a, b, L, s) => scatter(g, L, s, [[30, 26, 1.2, 0], [78, 68, 1, 20]], () => {
    for (let i = 0; i < 6; i++) { g.save(); g.rotate((i * Math.PI) / 3); const p = g.createLinearGradient(0, -3, 0, -20); p.addColorStop(0, shadeOf(b, -0.28)); p.addColorStop(0.45, b); g.fillStyle = p; g.beginPath(); g.ellipse(0, -11.5, 5.8, 9.4, 0, 0, 7); g.fill(); g.restore(); }
    ball(g, 0, 0, 5.2, '#E3A21F');
  }) },
  hearts: { name: 'Hearts', price: 4, minutes: 5, two: 1, draw: (g, a, b, L, s) => scatter(g, L, s, [[30, 26, 1.3, -12], [74, 66, 1, 14]], () => fill(g, b, HEART)) },
  stars: { name: 'Stars', price: 4, minutes: 5, two: 1, draw: (g, a, b, L, s) => scatter(g, L, s, [[32, 26, 1.1, -10], [76, 52, 0.6, 12], [44, 78, 0.75, 8]], () => fill(g, b, STAR)) },
  leopard: { name: 'Leopard', price: 6, minutes: 7, two: 1, draw: (g, a, b, L, s) => scatter(g, L, s, [[18, 14, 0.95, 0], [54, 6, 0.8, 200], [84, 20, 1, 70], [44, 40, 1.05, 150], [80, 54, 0.85, 220], [14, 58, 0.95, 40], [52, 74, 1, 300], [88, 84, 0.8, 120]], (i) => {
    g.fillStyle = shadeOf(b, 0.32); g.globalAlpha = 0.6; g.beginPath(); g.ellipse(0, 0, 8, 6.5, 0.4, 0, 7); g.fill(); g.globalAlpha = 1;
    fill(g, b, 'M-12 4C-16-7-6-14 3-12 6-11 5-7 1-7-5-7-7-3-7 2-7 6-11 8-12 4Z'); fill(g, b, i % 2 ? 'M9-7C15-2 13 9 5 11 1 12 0 8 3 6 8 4 7 0 6-4 6-8 8-9 9-7Z' : 'M10-6C14-1 13 4 10 5 7 4 8 0 7-4ZM-4 9C0 6 5 6 6 9 5 13-3 13-4 9Z');
  }) },
  tortoise: { name: 'Tortoiseshell', price: 6, minutes: 7, two: 1 },
  cherries: { name: 'Cherries', price: 6, minutes: 7, two: 1, draw: (g, a, b, L, s) => scatter(g, L, s, [[34, 34, 1.15, -6], [72, 80, 0.95, 10]], () => {
    line(g, '#55702F', 1.9, 'M-9 8C-8-6 0-14 6-18M10 10C10-4 8-12 6-18');
    fill(g, '#5F8537', 'M6-18C14-26 22-20 24-16 16-12 10-13 6-18Z'); line(g, '#8FB05C', 0.9, 'M7-18 21-17');
    ball(g, -9, 11, 8.6, b); ball(g, 10, 13, 8.6, b);
    g.fillStyle = '#ffffffd0'; g.beginPath(); g.ellipse(-12, 7.5, 1.5, 2.6, 0.6, 0, 7); g.ellipse(7, 9.5, 1.5, 2.6, 0.6, 0, 7); g.fill();
  }) },
  bow: { name: 'Bow', price: 7, minutes: 8, two: 1, draw: (g, a, b, L) => {
    g.save(); g.translate(50, L * 0.5); g.scale(1.35, 1.35);
    const loop = (flip) => { g.save(); g.scale(flip, 1); const s = g.createLinearGradient(0, 0, 28, 0); s.addColorStop(0, shadeOf(b, -0.42)); s.addColorStop(0.4, b); s.addColorStop(0.75, shadeOf(b, 0.3)); s.addColorStop(1, shadeOf(b, -0.12));
      g.fillStyle = s; g.fill(new Path2D('M2 2C8 9 13 20 17 28L10 25 5 31C2 20 0 10 0 2Z')); g.fill(new Path2D('M0 0C10-14 27-17 28-8S22 12 0 2Z')); line(g, shadeOf(b, -0.4), 1, 'M4-1C11-5 16-7 21-7M4 1C10 2 15 1 19-1M4 6 9 20'); g.restore(); };
    loop(1); loop(-1); ball(g, 0, 0, 5.4, b); g.restore();
  } },
  snowflake: { name: 'Snowflakes', price: 6, minutes: 7, two: 1, draw: (g, a, b, L, s) => scatter(g, L, s, [[36, 32, 1.25, 0], [78, 76, 0.75, 15]], () => { for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); line(g, b, 1.7, 'M0 0V-19M-5.5-17 0-11 5.5-17M-3.5-10 0-6 3.5-10'); } g.fillStyle = b; [[24, 22], [-26, 14], [14, -30]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 1.7, 0, 7); g.fill(); }); }) },
  flames: { name: 'Flames', price: 6, minutes: 7, two: 1, draw: (g, a, b, L, s) => {
    g.save(); if (s % 2) { g.translate(100, 0); g.scale(-1, 1); }
    const tongues = (k, color) => { let d = 'M-5-5H105'; const n = [[104, 0.4], [92, 0.72], [84, 0.38], [70, 0.62], [62, 0.42], [47, 0.86], [38, 0.4], [26, 0.66], [16, 0.36], [6, 0.56], [-5, 0.34]]; let px = 105; for (const [x, y] of n) { const Y = y * k * L; d += `C${px - 1} ${Y * 0.75} ${x + 5} ${Y * 0.8} ${x} ${Y}`; px = x; } fill(g, color, `${d}Z`); };
    tongues(1, shadeOf(b, -0.25)); tongues(0.86, b); tongues(0.55, shadeOf(b, 0.35)); g.restore();
  } },
};

// Swatches cut from Minh's photos. Keys look like "photo:<design id>:<index>".
export const photoSwatches = new Map();
export const designInfo = (key) => DESIGNS[key] || photoSwatches.get(key) || DESIGNS.solid;

export function nailPath(shape, L) {
  const s = L - 42;
  const tips = {
    square: `L4 13Q4 2 15 1 50-2 85 1 96 2 96 13L95 ${s}`,
    round: `L4 46C4 14 26 0 50 0S96 14 96 46L95 ${s}`,
    almond: `C3 ${L * 0.42} 24 1 50 0 76 1 97 ${L * 0.42} 95 ${s}`,
    coffin: `C4 ${L * 0.5} 15 ${L * 0.25} 21 7Q23 0 31 0L69 0Q77 0 79 7C85 ${L * 0.25} 96 ${L * 0.5} 95 ${s}`,
    stiletto: `C3 ${L * 0.48} 33 ${L * 0.2} 47 3Q50-2 53 3C67 ${L * 0.2} 97 ${L * 0.48} 95 ${s}`,
  };
  return `M50 ${L}C22 ${L} 6 ${L - 14} 5 ${s}${tips[shape] || tips.almond}C94 ${L - 14} 78 ${L} 50 ${L}Z`;
}

const clean = (n) => ({ ...n, design: DESIGNS[n.design] || photoSwatches.has(n.design) ? n.design : 'solid', a: hex(n.a, '#F4C6CF'), b: hex(n.b, '#FFFFFF'), tint: n.tint && hex(n.tint, '#EE86A2') });
/** The nail as an SVG <image>, cuticle at y = L. `sharp` is pixels per unit. */
export const nailImage = (nail, shape, length, sharp, seed) => {
  const L = LENGTH_UNITS[length] || 150;
  return `<image href="${renderNail(clean(nail), shape, L, sharp, seed)}" x="${-PAD}" y="${-PAD}" width="${100 + PAD * 2}" height="${L + PAD * 2}"/>`;
};
export const nailSvg = (nail, shape, length, seed = 0, sharp = 1) => `<svg class="nail" viewBox="-8 -8 116 ${(LENGTH_UNITS[length] || 150) + 20}" aria-hidden="true">${nailImage(nail, shape, length, sharp, seed)}</svg>`;

export const SKINS = [
  ['Porcelain', '#F6DCCB', '#D9AC94'], ['Fair', '#EFC6A8', '#CF9875'], ['Tan', '#D9A27A', '#B27B55'],
  ['Brown', '#AE7350', '#855135'], ['Deep', '#7B4A33', '#58311F'], ['Ebony', '#4F2E23', '#331A13'],
];
export const FINGERS = ['thumb', 'index', 'middle', 'ring', 'pinky'];

// x, y, angle, length and width of each finger on a right hand, seen from the back.
const HAND_BOX = [-45, 45, 415, 590];
const HAND = [
  [152, 520, -47, 192, 60], [143, 392, -9, 190, 53], [200, 376, -2, 222, 55], [256, 386, 5, 200, 53], [306, 416, 13, 158, 46],
];
const fingerPath = (len, w) => {
  const h = w / 2, t = h * 0.86;
  return `M${-h} 40L${-h} ${-len * 0.4}C${-h - 1} ${-len * 0.55} ${-t} ${-len * 0.62} ${-t} ${-len + t}C${-t} ${-len - 2} ${t} ${-len - 2} ${t} ${-len + t}C${t} ${-len * 0.62} ${h + 1} ${-len * 0.55} ${h} ${-len * 0.4}L${h} 40Z`;
};
// side: 0 = left hand (nails 0-4), 1 = right hand (nails 5-9)
// The hand is a softly shaded illustration on purpose; only the nails are realistic.
let handCount = 0;
export function handSvg(design, side, selected, { box = HAND_BOX, sharp = 1.6, still = false, label = `${side ? 'Right' : 'Left'} hand` } = {}) {
  const L = LENGTH_UNITS[design.length];
  const outline = nailPath(design.shape, L);
  const [, skin, crease] = SKINS[design.skin] || SKINS[1];
  const id = `hand${++handCount}`;
  const soft = (n) => `filter="url(#${id}b${n})"`;
  const glow = (x, y, r, o) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.8}" fill="url(#${id}w)" opacity="${o}"/>`;
  const fingers = HAND.map(([x, y, r, len, w], f) => {
    const h = w / 2, d = fingerPath(len, w), edge = d.replace(/^M(\S+) 40/, 'M$1 6').replace(/ 40Z$/, ' 6');
    return `<g transform="translate(${x} ${y}) rotate(${r})"><clipPath id="${id}f${f}"><path d="${d}"/></clipPath><path d="${d}" fill="${skin}"/><linearGradient id="${id}g${f}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${f ? -len * 0.02 : -len * 0.1}" y2="${-len * (f ? 0.34 : 0.5)}"><stop stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient><mask id="${id}m${f}" maskUnits="userSpaceOnUse" x="-60" y="-280" width="120" height="340"><rect x="-60" y="-280" width="120" height="340" fill="url(#${id}g${f})"/></mask><g clip-path="url(#${id}f${f})"><g mask="url(#${id}m${f})">` +
      `<path d="${edge}" fill="none" stroke="${crease}" stroke-width="11" opacity=".6" ${soft(6)}/>` +
      `<path d="M${h} 0V${-len * 0.94}" stroke="${crease}" stroke-width="12" opacity=".4" ${soft(6)}/>` +
      `<path d="M${-h * 0.25} ${-len * 0.12}V${-len * 0.72}" stroke="#fff" stroke-width="${h * 0.55}" stroke-linecap="round" opacity=".2" ${soft(6)}/>` +
      glow(0, -len + h * 0.9, w * 0.62, 0.55) + (f ? glow(0, -len * 0.38, w * 0.5, 0.2) : '') + '</g></g>' +
      (f ? [0.38, 0.64] : [0.5]).map((p) => `<path d="M${-w * 0.2} ${-len * p}q${w * 0.2} 4 ${w * 0.4} 0" fill="none" stroke="${crease}" stroke-width="1.8" stroke-linecap="round" opacity=".5"/>`).join('') + '</g>';
  }).join('');
  const palmPath = 'M116 380C117 424 108 440 84 462L131 541C160 568 172 596 172 660H300C300 604 330 520 330 410 318 372 268 366 222 360 170 356 128 352 116 380Z';
  const palm = `<clipPath id="${id}p"><path d="${palmPath}"/></clipPath><path d="${palmPath}" fill="${skin}"/>`;
  // Rounds off the gaps where the fingers meet.
  const webs = `<path fill="${skin}" d="M156 382V345H162Q168 374 172 345H180V382ZM218 382V342H226.6Q230 370 233.4 342H242V382ZM274 398V358H285Q290 386 297 358L308 364V402Z"/>`;
  const shading = `<g clip-path="url(#${id}p)"><path d="M131 541C160 568 172 596 172 665M300 665C300 604 330 520 330 410" fill="none" stroke="${crease}" stroke-width="16" opacity=".55" ${soft(9)}/>` +
    `<path d="M172 420 196 540M224 410 226 540M276 420 256 540" fill="none" stroke="${crease}" stroke-width="8" opacity=".1" ${soft(9)}/>` +
    `<path d="M200 405 212 550M252 410 242 550" fill="none" stroke="#fff" stroke-width="16" opacity=".07" ${soft(9)}/></g>` +
    [[150, 402], [203, 390], [256, 398], [301, 424]].map(([x, y]) => glow(x, y, 24, 0.16) + `<path d="M${x - 10} ${y}q10-5 20 0" fill="none" stroke="${crease}" stroke-width="1.8" stroke-linecap="round" opacity=".3"/>`).join('');
  const defs = `<defs>${[6, 9].map((n) => `<filter id="${id}b${n}" x="-60" y="-280" width="460" height="1000" filterUnits="userSpaceOnUse"><feGaussianBlur stdDeviation="${n}"/></filter>`).join('')}<radialGradient id="${id}w"><stop stop-color="#D9485A" stop-opacity=".42"/><stop offset="1" stop-color="#D9485A" stop-opacity="0"/></radialGradient></defs>`;
  const nails = HAND.map(([x, y, r, len, w], f) => {
    const i = side * 5 + f;
    const k = (w * 0.7) / 100;
    const at = `transform="translate(${x} ${y}) rotate(${r}) translate(${-50 * k} ${-len + w * 0.76 - L * k}) scale(${k})"`;
    const nail = nailImage(design.nails[i], design.shape, design.length, sharp, f);
    if (still) return `<g ${at}>${nail}</g>`;
    const name = `${side ? 'Right' : 'Left'} ${FINGERS[f]}: ${designInfo(design.nails[i].design).name}`;
    return `<g class="pick" role="button" tabindex="0" data-nail="${i}" data-k="nail${i}" aria-pressed="${selected.has(i)}" aria-label="${esc(name)}" ${at}>` +
      `<rect x="-22" y="-14" width="144" height="${L + 40}" fill="transparent"/>${nail}<path class="ring" d="${outline}"/></g>`;
  }).join('');
  return `<svg class="hand" viewBox="${box.join(' ')}" role="${still ? 'img' : 'group'}" aria-label="${esc(label)}"><g ${side ? '' : 'transform="translate(325 0) scale(-1 1)"'}>${defs}${palm}${webs}${fingers}${shading}${nails}</g></svg>`;
}
