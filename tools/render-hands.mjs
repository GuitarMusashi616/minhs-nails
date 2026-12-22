// Renders assets/hands/*.webp: one ray-marched 3D hand, shaded for each skin tone.
// Only needed if the hand itself changes. Usage: node tools/render-hands.mjs <outDir> [scale] [samples]
// Writes raw RGBA files (<index>.rgba); convert them to .webp with any image tool.
import { writeFileSync } from 'node:fs';
import { SKINS, HAND, HAND_BOX } from '../js/nails.js';

const [out = '.', S = 2, SS = 2] = process.argv.slice(2);
const scale = +S, ss = +SS;
const [bx, by, bw, bh] = HAND_BOX;
const W = Math.round(bw * scale), H = Math.round(bh * scale);
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * h * k / 6; };
const hash = (x, y) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return mix(mix(hash(i, j), hash(i + 1, j), f), mix(hash(i, j + 1), hash(i + 1, j + 1), f), g); };
const fbm = (x, y) => noise(x, y) * .5 + noise(x * 2.1 + 7, y * 2.1) * .3 + noise(x * 4.3, y * 4.3 + 9) * .2;

// Capsule with a different radius at each end.
const cone = (p, a, b, ra, rb) => {
  const vx = b[0] - a[0], vy = b[1] - a[1], vz = b[2] - a[2];
  const wx = p[0] - a[0], wy = p[1] - a[1], wz = p[2] - a[2];
  const t = clamp((wx * vx + wy * vy + wz * vz) / (vx * vx + vy * vy + vz * vz));
  return Math.hypot(wx - vx * t, wy - vy * t, wz - vz * t) - mix(ra, rb, t);
};
const fingers = HAND.map(([x, y, deg, len, w], i) => {
  const r = deg * Math.PI / 180, dx = Math.sin(r), dy = -Math.cos(r);
  const at = (t, z) => [x + dx * len * t, y + dy * len * t, z];
  const tip = 1 - w * .43 / len;
  const thumb = i === 0;
  const joints = thumb ? [.46] : [.42, .7];
  const seg = thumb
    ? [[at(-.1, 2), at(.2, 6), .5, .47], [at(.2, 6), at(.46, 8), .47, .5], [at(.46, 8), at(.7, 3), .5, .5], [at(.7, 3), at(tip, 0), .5, .43]]
    : [[at(-.12, 6), at(.2, 12), .5, .47], [at(.2, 12), at(.42, 14), .47, .49], [at(.42, 14), at(.57, 9), .49, .455], [at(.57, 9), at(.7, 7), .455, .465], [at(.7, 7), at(.85, 2), .465, .455], [at(.85, 2), at(tip, 0), .455, .415]];
  return { x, y, dx, dy, len, w, joints, seg: seg.map(([a, b, p, q]) => [a, b, p * w, q * w]) };
});
const wrist = [[196, 610, 0], [214, 612, 6], [238, 612, 6], [258, 608, 0]];
const palm = fingers.slice(1).map((f, i) => [[f.x, f.y, 8 - Math.abs(i - 1) * 3], wrist[i], 28, 33]);
palm.push([[168, 452, -8], [190, 560, -8], 27, 36], [[292, 470, -8], [270, 590, -8], 29, 34], [[226, 440, -2], [226, 700, -2], 36, 33], [[196, 610, -2], [204, 720, -2], 33, 32], [[258, 608, -2], [250, 720, -2], 33, 32]);
const thenar = [[[204, 604, -10], [152, 520, 0], 36, 31]];

function sdf(p) {
  let d = 1e9;
  for (const c of palm) d = smin(d, cone(p, ...c), 30);
  for (const c of thenar) d = smin(d, cone(p, ...c), 34);
  let best = d;
  for (const f of fingers) {
    let g = 1e9;
    for (const c of f.seg) g = smin(g, cone(p, ...c), 12);
    best = Math.min(best, smin(d, g, 24));
  }
  return best;
}
// Fine relief: knuckle folds, pores and the crossed lines of real skin.
function relief(x, y) {
  let h = 0, red = 0;
  for (const f of fingers) {
    const px = x - f.x, py = y - f.y;
    const along = (px * f.dx + py * f.dy), across = px * -f.dy + py * f.dx;
    const u = across / (f.w * .5);
    if (Math.abs(u) < 1.15 && along > -20 && along < f.len + 8) {
      for (const [n, j] of f.joints.entries()) {
        const s = along - f.len * j, r = n ? 7 : 12;
        const env = Math.exp(-(s * s) / (r * r)) * (1 - smooth(.45, .95, Math.abs(u)));
        const warp = s + (n ? 1.5 : 3.2) * u * u * Math.sign(s || 1) + (fbm(across * .09 + j * 31, s * .13) - .5) * 6;
        const k = n ? 3.6 : 4.6;
        const wave = Math.abs(((warp / k) % 1 + 1) % 1 - .5) * 2;
        h -= env * smooth(.5, 1, wave) * (n ? .5 : .75);
        red += env * .7;
      }
      red += smooth(f.len * .8, f.len, along) * .75 * (1 - smooth(.9, 1.15, Math.abs(u)));
    }
    if (f !== fingers[0]) red += Math.exp(-(px * px + py * py) / 420) * .7;
  }
  const tex = Math.abs(noise(x * .55 + y * .3, y * .5 - x * .3) - .5) + Math.abs(noise(x * .5 - y * .42 + 40, y * .42 + x * .4) - .5);
  h += tex * .32 + noise(x * 1.6, y * 1.6) * .07;
  return [h, clamp(red)];
}

const lin = (h) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);
const norm = (v) => { const l = Math.hypot(...v); return v.map((a) => a / l); };
const L = norm([-.5, -.62, .72]), Hv = norm([L[0], L[1], L[2] + 1]), F = norm([.8, .2, .5]);
const acc = SKINS.map(() => new Float32Array(W * H * 4));
for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) for (let s = 0; s < ss * ss; s++) {
  const x = bx + (i + ((s % ss) + .5) / ss) / scale, y = by + (j + (Math.floor(s / ss) + .5) / ss) / scale;
  let z = 60, hit = false;
  for (let n = 0; n < 70 && z > -45; n++) { const d = sdf([x, y, z]); if (d < .04) { hit = true; break; } z -= d * .9; }
  if (!hit) continue;
  const e = .6, d = (a, b, c) => sdf([x + a, y + b, z + c]);
  let N = norm([d(e, 0, 0) - d(-e, 0, 0), d(0, e, 0) - d(0, -e, 0), d(0, 0, e) - d(0, 0, -e)]);
  const [h0, red] = relief(x, y), hx = relief(x + .4, y)[0], hy = relief(x, y + .4)[0];
  N = norm([N[0] - (hx - h0) / .4 * .55, N[1] - (hy - h0) / .4 * .55, N[2]]);
  let ao = 1;
  for (const q of [4, 10, 20]) ao -= Math.max(0, q - sdf([x + N[0] * q, y + N[1] * q, z + N[2] * q])) / q * .2;
  ao = clamp(ao, .3);
  let shadow = 1;
  for (let t = 4; t < 70;) { const q = sdf([x + L[0] * t, y + L[1] * t, z + L[2] * t]); shadow = Math.min(shadow, clamp(.5 + q * 5 / t)); if (shadow < .02) break; t += Math.max(q, 2.5); }
  const nl = N[0] * L[0] + N[1] * L[1] + N[2] * L[2], nf = Math.max(0, N[0] * F[0] + N[1] * F[1] + N[2] * F[2]);
  const nh = Math.max(0, N[0] * Hv[0] + N[1] * Hv[1] + N[2] * Hv[2]);
  const spec = (nh ** 22 * .06 + nh ** 70 * .035) * mix(.5, 1, shadow) * (.7 + .6 * noise(x * .9, y * .9));
  const rim = (1 - clamp(N[2])) ** 3;
  const blotch = fbm(x * .035, y * .035) - .5;
  SKINS.forEach(([, c], n) => {
    const a = lin(c), dark = 1 - clamp((a[0] - .08) / .6), buf = acc[n], o = (j * W + i) * 4;
    for (let k = 0; k < 3; k++) {
      const wrap = [.5, .3, .24][k];
      const diff = clamp((nl + wrap) / (1 + wrap)) * mix([.5, .34, .3][k], 1, shadow);
      const tone = 1 + red * mix([.02, -.17, -.13][k], [-.2, -.24, -.24][k], dark) + blotch * [.08, .17, .15][k];
      const amb = [.33, .31, .33][k] * mix([.6, .5, .5][k], 1, ao);
      buf[o + k] += a[k] * tone * (diff * .78 + amb * ao * .92 + nf * .07) + spec * mix(.8, 1.25, dark) + rim * a[k] * .12;
    }
    buf[o + 3] += 1;
  });
}
SKINS.forEach((_, n) => {
  const px = Buffer.alloc(W * H * 4), buf = acc[n];
  for (let o = 0; o < px.length; o += 4) {
    const c = buf[o + 3]; if (!c) continue;
    for (let k = 0; k < 3; k++) px[o + k] = 255 * clamp(buf[o + k] / c) ** (1 / 2.2);
    px[o + 3] = 255 * c / (ss * ss);
  }
  writeFileSync(`${out}/${n}.rgba`, px);
});
console.log(W, H);
