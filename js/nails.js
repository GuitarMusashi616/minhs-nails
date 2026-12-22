// Draws a nail as SVG. Every nail lives in a box 100 wide and L tall:
// y = 0 is the free edge, y = L is the cuticle.
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const hex = (c, fallback) => (/^#[0-9a-f]{6}$/i.test(c || '') ? c : fallback);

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

function rng(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}
const rect = (fill, L) => `<rect x="-5" y="-5" width="110" height="${L + 10}" fill="${fill}"/>`;
// Repeats a motif down the nail so it suits any length.
const scatter = (L, points, draw) => {
  let out = '';
  for (let row = 0; row * 92 < L; row++) points.forEach(([x, y, s, r], i) => {
    out += `<g transform="translate(${x} ${y + row * 92}) rotate(${r || 0}) scale(${s})">${draw(i + row)}</g>`;
  });
  return out;
};
const HEART = 'M0 12C-20-2-11-16 0-7 11-16 20-2 0 12Z';
const STAR = 'M0-14 3.6-4.5 13.5-4.3 5.7 2 8.4 11.6 0 6-8.4 11.6-5.7 2-13.5-4.3-3.6-4.5Z';

// price and minutes are per nail. `two` marks designs that use the accent colour.
export const DESIGNS = {
  solid: { name: 'Solid', price: 0, minutes: 0, draw: (a, b, L) => rect(a, L) },
  french: { name: 'French tip', price: 2, minutes: 2, two: 1, draw: (a, b, L) => rect(a, L) + `<path fill="${b}" d="M-5-5H105V${L * 0.3 + 16}Q50 ${L * 0.3 - 26}-5 ${L * 0.3 + 16}Z"/>` },
  ombre: { name: 'Ombré', price: 3, minutes: 3, two: 1, draw: (a, b, L, id) => `<linearGradient id="${id}" x2="0" y2="1"><stop offset=".1" stop-color="${b}"/><stop offset=".85" stop-color="${a}"/></linearGradient>` + rect(`url(#${id})`, L) },
  aura: { name: 'Aura', price: 4, minutes: 4, two: 1, draw: (a, b, L, id) => `<radialGradient id="${id}" cx=".5" cy=".5" r=".48"><stop offset=".12" stop-color="${b}"/><stop offset="1" stop-color="${b}" stop-opacity="0"/></radialGradient>` + rect(a, L) + rect(`url(#${id})`, L) },
  cateye: { name: 'Cat eye', price: 4, minutes: 4, two: 1, draw: (a, b, L, id) => `<linearGradient id="${id}" x1="0" y1=".15" x2="1" y2=".85"><stop offset=".25" stop-color="${b}" stop-opacity="0"/><stop offset=".47" stop-color="${b}"/><stop offset=".53" stop-color="#fff" stop-opacity=".85"/><stop offset=".59" stop-color="${b}"/><stop offset=".8" stop-color="${b}" stop-opacity="0"/></linearGradient>` + rect(a, L) + rect(`url(#${id})`, L) },
  glitterfade: { name: 'Glitter fade', price: 3, minutes: 3, two: 1, draw: (a, b, L) => {
    const r = rng(77); let o = rect(a, L);
    for (let i = 0; i < 150; i++) { const y = r() ** 2.1 * L * 0.85; o += `<circle cx="${(r() * 100).toFixed(1)}" cy="${y.toFixed(1)}" r="${(1 + r() * 2.8).toFixed(1)}" fill="${r() > 0.75 ? '#fff' : b}"/>`; }
    return o; } },
  marble: { name: 'Marble', price: 5, minutes: 6, two: 1, draw: (a, b, L) => rect(a, L) + `<g fill="none" stroke="${b}"><path stroke-width="16" opacity=".16" d="M-5 ${L * 0.2}C40 ${L * 0.3} 40 ${L * 0.5} 105 ${L * 0.55}"/><path stroke-width="3" opacity=".75" d="M-5 ${L * 0.16}C30 ${L * 0.2} 34 ${L * 0.42} 58 ${L * 0.45}S86 ${L * 0.6} 105 ${L * 0.58}"/><path stroke-width="1.6" opacity=".7" d="M34 ${L * 0.33}C30 ${L * 0.5} 52 ${L * 0.62} 40 ${L * 0.78}S52 ${L * 0.92} 48 ${L}M58 ${L * 0.45}C68 ${L * 0.3} 62 ${L * 0.16} 82-5"/><path stroke-width="9" opacity=".12" d="M-5 ${L * 0.72}C40 ${L * 0.66} 60 ${L * 0.86} 105 ${L * 0.84}"/></g>` },
  swirl: { name: 'Swirls', price: 5, minutes: 6, two: 1, draw: (a, b, L) => rect(a, L) + `<g fill="none" stroke="${b}" stroke-linecap="round"><path stroke-width="13" d="M18-8C-10 ${L * 0.25} 92 ${L * 0.3} 60 ${L * 0.55}S0 ${L * 0.8} 34 ${L + 8}"/><path stroke-width="5" d="M48-8C22 ${L * 0.2} 122 ${L * 0.32} 84 ${L * 0.6}S40 ${L * 0.84} 66 ${L + 8}"/></g>` },
  dots: { name: 'Dots', price: 3, minutes: 3, two: 1, draw: (a, b, L) => { let o = rect(a, L); for (let y = 10, k = 0; y < L; y += 21, k++) for (let x = k % 2 ? 6 : 21; x < 104; x += 29) o += `<circle cx="${x}" cy="${y}" r="6" fill="${b}"/>`; return o; } },
  checker: { name: 'Checker', price: 4, minutes: 5, two: 1, draw: (a, b, L) => { let o = rect(a, L); for (let r = 0; r * 25 < L; r++) for (let c = r % 2; c < 4; c += 2) o += `<rect x="${c * 25}" y="${r * 25}" width="25" height="25" fill="${b}"/>`; return o; } },
  gingham: { name: 'Gingham', price: 5, minutes: 6, two: 1, draw: (a, b, L) => { let o = rect(a, L) + `<g fill="${b}" opacity=".5">`; for (let x = 8; x < 100; x += 34) o += `<rect x="${x}" y="-5" width="17" height="${L + 10}"/>`; o += `</g><g fill="${b}" opacity=".5">`; for (let y = 6; y < L; y += 34) o += `<rect x="-5" y="${y}" width="110" height="17"/>`; return o + '</g>'; } },
  daisy: { name: 'Daisies', price: 5, minutes: 6, two: 1, draw: (a, b, L) => rect(a, L) + scatter(L, [[30, 26, 1.15, 0], [76, 66, 0.95, 20]], () => [0, 72, 144, 216, 288].map((d) => `<ellipse cy="-11" rx="7" ry="10" fill="${b}" transform="rotate(${d})"/>`).join('') + '<circle r="5.5" fill="#EDB12F"/>') },
  hearts: { name: 'Hearts', price: 4, minutes: 5, two: 1, draw: (a, b, L) => rect(a, L) + scatter(L, [[30, 26, 1.3, -12], [74, 66, 1, 14]], () => `<path d="${HEART}" fill="${b}"/>`) },
  stars: { name: 'Stars', price: 4, minutes: 5, two: 1, draw: (a, b, L) => rect(a, L) + scatter(L, [[32, 26, 1.1, -10], [76, 52, 0.6, 12], [44, 78, 0.75, 8]], () => `<path d="${STAR}" fill="${b}"/>`) },
  leopard: { name: 'Leopard', price: 6, minutes: 7, two: 1, draw: (a, b, L) => rect(a, L) + scatter(L, [[20, 18, 1, 0], [66, 22, 1.1, 70], [42, 50, 1.05, 150], [88, 56, 0.9, 220], [14, 72, 0.95, 40], [64, 82, 1, 300]], () => `<path d="M-9 5C-14-6-3-13 4-10M9-5C13 5 4 12-4 10" fill="none" stroke="${b}" stroke-width="6" stroke-linecap="round"/><circle r="4.5" fill="${b}" opacity=".35"/>`) },
  tortoise: { name: 'Tortoiseshell', price: 6, minutes: 7, two: 1, draw: (a, b, L) => rect(a, L) + scatter(L, [[22, 20, 1.3, 20], [74, 34, 1.5, 100], [34, 66, 1.4, 200], [86, 84, 1.1, 310]], () => `<path d="M-16-3C-12-15 4-14 12-8S16 9 4 12-20 8-16-3Z" fill="${b}" opacity=".35"/><path d="M-10-2C-8-10 3-9 8-5S9 5 2 7-13 5-10-2Z" fill="${b}" opacity=".85"/>`) },
  cherries: { name: 'Cherries', price: 6, minutes: 7, two: 1, draw: (a, b, L) => rect(a, L) + scatter(L, [[34, 32, 1.15, -6], [74, 78, 0.95, 10]], () => `<path d="M-9 8C-8-6 0-14 6-18M10 10C10-4 8-12 6-18" fill="none" stroke="#4C6B2F" stroke-width="2.6"/><path d="M6-18C14-26 22-20 24-16 16-12 10-13 6-18Z" fill="#6D8F3F"/><circle cx="-9" cy="11" r="8.5" fill="${b}"/><circle cx="10" cy="13" r="8.5" fill="${b}"/><circle cx="-12" cy="8" r="2" fill="#fff" opacity=".8"/><circle cx="7" cy="10" r="2" fill="#fff" opacity=".8"/>`) },
  bow: { name: 'Bow', price: 7, minutes: 8, two: 1, draw: (a, b, L) => rect(a, L) + `<g transform="translate(50 ${L * 0.52}) scale(1.35)" fill="${b}"><path d="M-3 3C-10 10-14 20-17 27L-9 25-5 31C-2 20 0 10 0 4 0 10 2 20 5 31L9 25 17 27C14 20 10 10 3 3Z" opacity=".85"/><path d="M0 0C-10-14-27-17-28-8S-22 12 0 2C22 12 29 1 28-8S10-14 0 0Z"/><path d="M-6 0-20-5M6 0 20-5" stroke="#000" stroke-opacity=".18" stroke-width="2"/><rect x="-5" y="-5" width="10" height="11" rx="4"/><rect x="-5" y="-5" width="10" height="11" rx="4" fill="#000" opacity=".14"/></g>` },
  snowflake: { name: 'Snowflakes', price: 6, minutes: 7, two: 1, draw: (a, b, L) => rect(a, L) + scatter(L, [[36, 32, 1.25, 0], [78, 76, 0.75, 15]], () => `<g stroke="${b}" stroke-width="2.6" stroke-linecap="round" fill="none">${[0, 60, 120, 180, 240, 300].map((d) => `<path transform="rotate(${d})" d="M0 0V-18M-5-15 0-10 5-15"/>`).join('')}</g>`) },
  flames: { name: 'Flames', price: 6, minutes: 7, two: 1, draw: (a, b, L) => rect(a, L) + `<path fill="${b}" d="M-5-5H105V${L * 0.36}C96 ${L * 0.5} 94 ${L * 0.58} 88 ${L * 0.66} 86 ${L * 0.5} 80 ${L * 0.36} 72 ${L * 0.34} 64 ${L * 0.44} 62 ${L * 0.62} 52 ${L * 0.8} 48 ${L * 0.6} 44 ${L * 0.44} 34 ${L * 0.36} 26 ${L * 0.42} 24 ${L * 0.52} 16 ${L * 0.6} 14 ${L * 0.46} 6 ${L * 0.38}-5 ${L * 0.34}Z"/>` },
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

let uid = 0;
export function nailMarkup(nail, shape, length) {
  const L = LENGTH_UNITS[length] || 150;
  const id = `n${++uid}`;
  const d = nailPath(shape, L);
  const a = hex(nail.a, '#F4C6CF');
  const b = hex(nail.b, '#FFFFFF');
  const photo = photoSwatches.get(nail.design);
  const art = photo
    ? `<image href="${esc(photo.src)}" x="-1" y="-1" width="102" height="${L + 2}" preserveAspectRatio="xMidYMid slice"/>` +
      (nail.tint ? `<rect width="100" height="${L}" fill="${hex(nail.tint, '#EE86A2')}" style="mix-blend-mode:color"/>` : '')
    : (DESIGNS[nail.design] || DESIGNS.solid).draw(a, b, L, `${id}p`);

  let finish = '';
  if (nail.finish === 'chrome') finish = `<linearGradient id="${id}f" x2="1" y2=".25"><stop stop-color="#fff" stop-opacity=".1"/><stop offset=".22" stop-color="#fff" stop-opacity=".85"/><stop offset=".4" stop-color="#5a5570" stop-opacity=".2"/><stop offset=".62" stop-color="#fff" stop-opacity=".65"/><stop offset=".8" stop-color="#4b4560" stop-opacity=".2"/><stop offset="1" stop-color="#fff" stop-opacity=".45"/></linearGradient>${rect(`url(#${id}f)`, L)}`;
  if (nail.finish === 'glitter') {
    const r = rng(41);
    for (let i = 0; i < 75; i++) finish += `<circle cx="${(r() * 100).toFixed(1)}" cy="${(r() * L).toFixed(1)}" r="${(0.8 + r() * 1.7).toFixed(1)}" fill="${['#fff', '#FFE9A8', '#FFD3E4'][i % 3]}" opacity="${(0.5 + r() * 0.5).toFixed(2)}"/>`;
  }
  const shine = nail.finish === 'matte'
    ? `<rect width="100" height="${L}" fill="#fff" opacity=".07"/>`
    : `<path d="M22 ${L - 34}C17 ${L * 0.6} 20 ${L * 0.42} 31 ${L * 0.24}" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".6"/><circle cx="24" cy="${L - 20}" r="3.6" fill="#fff" opacity=".6"/>`;
  const gem = nail.gem
    ? [[50, 24, 7], [37, 34, 4.4], [63, 34, 4.4]].map(([x, up, r]) => `<g transform="translate(${x} ${L - up})"><circle r="${r}" fill="#EAF3FB" stroke="#8C97AB" stroke-width="1"/><path d="M0 ${-r}L${r} 0 0 ${r} ${-r} 0Z" fill="#fff"/><path d="M0 0L${r} 0 0 ${r}Z" fill="#A9BBD6"/></g>`).join('')
    : '';
  return `<clipPath id="${id}c"><path d="${d}"/></clipPath><linearGradient id="${id}s"><stop stop-color="#2a0613" stop-opacity=".26"/><stop offset=".2" stop-color="#2a0613" stop-opacity="0"/><stop offset=".8" stop-color="#2a0613" stop-opacity="0"/><stop offset="1" stop-color="#2a0613" stop-opacity=".3"/></linearGradient><g clip-path="url(#${id}c)" style="isolation:isolate">${art}${finish}${rect(`url(#${id}s)`, L)}${shine}${gem}</g>`;
}

export const nailSvg = (nail, shape, length) => {
  const L = LENGTH_UNITS[length] || 150;
  return `<svg class="nail" viewBox="-2 -3 104 ${L + 6}" aria-hidden="true">${nailMarkup(nail, shape, length)}</svg>`;
};

export const SKINS = [
  ['Porcelain', '#F6DCCB', '#D9AC94'], ['Fair', '#EFC6A8', '#CF9875'], ['Tan', '#D9A27A', '#B27B55'],
  ['Brown', '#AE7350', '#855135'], ['Deep', '#7B4A33', '#58311F'], ['Ebony', '#4F2E23', '#331A13'],
];
export const FINGERS = ['thumb', 'index', 'middle', 'ring', 'pinky'];

// x, y, angle, length and width of each finger on a right hand, seen from the back.
const HAND = [
  [152, 520, -47, 192, 60], [143, 392, -9, 190, 53], [200, 376, -2, 222, 55], [256, 386, 5, 200, 53], [306, 416, 13, 158, 46],
];
const fingerPath = (len, w) => {
  const h = w / 2, t = h * 0.86;
  return `M${-h} 40L${-h} ${-len * 0.4}C${-h - 1} ${-len * 0.55} ${-t} ${-len * 0.62} ${-t} ${-len + t}C${-t} ${-len - 2} ${t} ${-len - 2} ${t} ${-len + t}C${t} ${-len * 0.62} ${h + 1} ${-len * 0.55} ${h} ${-len * 0.4}L${h} 40Z`;
};

// side: 0 = left hand (nails 0-4), 1 = right hand (nails 5-9)
export function handSvg(design, side, selected) {
  const [, skin, crease] = SKINS[design.skin] || SKINS[1];
  const L = LENGTH_UNITS[design.length];
  const outline = nailPath(design.shape, L);
  const fingers = HAND.map(([x, y, r, len, w], f) => {
    const i = side * 5 + f;
    const k = (w * 0.7) / 100;
    const on = selected.has(i);
    const label = `${side ? 'Right' : 'Left'} ${FINGERS[f]}: ${designInfo(design.nails[i].design).name}`;
    const folds = f === 0 ? [0.5] : [0.36, 0.62];
    return `<g transform="translate(${x} ${y}) rotate(${r})"><path d="${fingerPath(len, w)}" fill="${skin}"/>` +
      folds.map((p) => `<path d="M${-w * 0.24} ${-len * p}q${w * 0.24} 5 ${w * 0.48} 0M${-w * 0.17} ${-len * p + 7}q${w * 0.17} 4 ${w * 0.34} 0" fill="none" stroke="${crease}" stroke-width="2" stroke-linecap="round" opacity=".55"/>`).join('') +
      `<g class="pick" role="button" tabindex="0" data-nail="${i}" data-k="nail${i}" aria-pressed="${on}" aria-label="${esc(label)}" transform="translate(${-50 * k} ${-len + w * 0.76 - L * k}) scale(${k})">` +
      `<rect x="-22" y="-14" width="144" height="${L + 40}" fill="transparent"/><path d="${outline}" fill="${crease}" opacity=".5" transform="translate(0 4)"/>` +
      nailMarkup(design.nails[i], design.shape, design.length) +
      `<path class="ring" d="${outline}"/></g></g>`;
  }).join('');
  const palm = `<path fill="${skin}" d="M116 380C117 424 108 440 84 462L131 541C160 568 172 596 172 660H300C300 604 330 520 330 410 318 372 268 366 222 360 170 356 128 352 116 380Z"/>`;
  const knuckles = [[150, 402], [203, 390], [256, 398], [301, 424]].map(([x, y]) => `<path d="M${x - 12} ${y}q12-6 24 0" fill="none" stroke="${crease}" stroke-width="2" stroke-linecap="round" opacity=".35"/>`).join('');
  return `<svg class="hand" viewBox="-45 45 415 590" role="group" aria-label="${side ? 'Right' : 'Left'} hand"><g ${side ? '' : 'transform="translate(325 0) scale(-1 1)"'}>${palm}${fingers}${knuckles}</g></svg>`;
}
