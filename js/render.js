// Shades a nail pixel by pixel, the way a photo of one looks: a curved, clear-coated surface
// reflecting a softbox. Lighting was modelled on real manicure photos (credits in the README).
import { DESIGNS, nailPath, photoSwatches } from './nails.js';

export const PAD = 16; // room around the nail for its soft shadow, in nail units
const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const mix = (a, b, t) => a + (b - a) * t;
const step = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const noise = (x, y) => {
  const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f *= f * (3 - 2 * f); g *= g * (3 - 2 * g);
  return mix(mix(hash(i, j), hash(i + 1, j), f), mix(hash(i, j + 1), hash(i + 1, j + 1), f), g);
};
const fbm = (x, y) => noise(x, y) * 0.52 + noise(x * 2.1 + 5, y * 2.1) * 0.28 + noise(x * 4.3, y * 4.3 + 9) * 0.2;
// Squared values stand in for linear light.
const linear = (h) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2);

// Designs that are easier to describe per pixel than to draw.
const SURFACES = {
  marble(x, y, L, A, B, s) {
    const wx = x * 0.02 + s * 3.7, wy = y * 0.014 + s;
    const w = fbm(wx * 1.6 + 3, wy * 1.6), r = Math.abs(fbm(wx + w * 1.7, wy + w * 1.4 + x * 0.008) - 0.5);
    const fine = Math.abs(fbm(wx * 2.2 + 11 + w, wy * 2.1 + w * 2) - 0.5);
    const v = clamp((1 - step(0, 0.018, r)) * 0.8 + (1 - step(0, 0.12, r)) * 0.32 + (1 - step(0, 0.009, fine)) * 0.35);
    return [0, 1, 2].map((k) => mix(A[k], B[k], v));
  },
  tortoise(x, y, L, A, B, s) {
    const n = fbm(x * 0.034 + s * 5, y * 0.03 + 2), m = fbm(x * 0.05 + 20, y * 0.045 + s * 3);
    const v = clamp(step(0.47, 0.62, n) * 0.95 + step(0.5, 0.68, m) * 0.5), glow = 0.75 + 0.65 * fbm(x * 0.03, y * 0.03 + 40);
    return [0, 1, 2].map((k) => mix(A[k] * glow, B[k], v));
  },
  cateye(x, y, L, A, B, s) {
    const d = (x - 50) * 0.62 + (y - L * 0.5) * -0.42 + (noise(x * 0.05, y * 0.05 + s) - 0.5) * 9;
    const grain = 0.55 + 0.9 * hash((x * 2) | 0, (y * 2) | 0);
    const band = Math.exp(-(d * d) / 70) * 1.1 + Math.exp(-(d * d) / 700) * 0.42;
    return [0, 1, 2].map((k) => A[k] + (B[k] * 0.95 + 0.08) * band * grain);
  },
};

// One flake per jittered cell, each tilted its own way, so some flash and most stay dim.
function flake(x, y, size, tilt) {
  const cx = Math.floor(x / size), cy = Math.floor(y / size);
  let best = 9, id = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const h = hash(cx + i, cy + j), fx = (cx + i + 0.2 + h * 0.6) * size, fy = (cy + j + 0.2 + hash(cy + j, cx + i + 99) * 0.6) * size;
    const d = Math.max(Math.abs(x - fx), Math.abs(y - fy) * 0.87 + Math.abs(x - fx) * 0.5) / size;
    if (d < best) { best = d; id = h; }
  }
  const flash = Math.max(0, Math.cos((id * 7.3 + tilt) * TAU)) ** 5;
  return [best < 0.5 ? 0.3 + flash * 2.1 : 0.12, id];
}

// What the nail reflects: a tall softbox to the left, a thin strip light to the right.
function room(rx, ry) {
  const key = step(-0.8, -0.74, rx) * (1 - step(-0.5, -0.41, rx)) * step(-0.62, -0.5, ry) * (1 - step(0.34, 0.5, ry));
  const strip = step(0.7, 0.75, rx) * (1 - step(0.83, 0.88, rx)) * step(-0.4, -0.2, ry) * (1 - step(0.1, 0.42, ry));
  return key * mix(1, 0.72, clamp(ry + 0.5)) + strip * 0.32;
}

let maskCanvas;
function paintArt(nail, L, S, seed) {
  const c = document.createElement('canvas');
  c.width = 100 * S; c.height = Math.round(L * S);
  const g = c.getContext('2d', { willReadFrequently: true });
  g.scale(S, S);
  const photo = photoSwatches.get(nail.design);
  if (photo?.img) {
    const { width: w, height: h } = photo.img, k = Math.max(100 / w, L / h);
    g.drawImage(photo.img, 50 - (w * k) / 2, L / 2 - (h * k) / 2, w * k, h * k);
    if (nail.tint) { g.globalCompositeOperation = 'color'; g.fillStyle = nail.tint; g.fillRect(0, 0, 100, L); }
  } else {
    g.fillStyle = nail.a; g.fillRect(0, 0, 100, L);
    DESIGNS[nail.design]?.draw?.(g, nail.a, nail.b, L, seed);
  }
  return g.getImageData(0, 0, c.width, c.height);
}

function gems(g, L) {
  for (const [x, up, r] of [[50, 27, 8], [36, 38, 4.6], [64, 38, 4.6], [50, 45, 3]]) {
    g.save(); g.translate(x, L - up);
    g.fillStyle = 'rgba(20,5,15,.4)'; g.beginPath(); g.ellipse(r * 0.18, r * 0.26, r * 1.06, r * 1.03, 0, 0, TAU); g.fill();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU, b = ((i + 1) / 16) * TAU, v = hash(i, r * 10 | 0);
      const tone = ['#ffffff', '#9fb0c8', '#dfe9f7', '#6f7d96', '#f6e9ff', '#c4ecf4'][(v * 6) | 0];
      g.fillStyle = tone; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); g.lineTo(Math.cos(b) * r, Math.sin(b) * r); g.fill();
    }
    const t = g.createLinearGradient(-r * 0.5, -r * 0.5, r * 0.5, r * 0.5); t.addColorStop(0, '#fff'); t.addColorStop(0.5, '#cfdcee'); t.addColorStop(1, '#8896b0');
    g.fillStyle = t; g.beginPath(); for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * TAU; g.lineTo(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55); } g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(-r * 0.3, -r * 0.35, r * 0.16, 0, TAU); g.fill();
    g.restore();
  }
}

const cache = new Map();
/** Returns a PNG data URL covering (-PAD, -PAD) to (100 + PAD, L + PAD). S is pixels per nail unit. */
export function renderNail(nail, shape, L, S = 1.6, seed = 0) {
  const key = [nail.design, nail.a, nail.b, nail.tint, nail.finish, !!nail.gem, shape, L, S, seed].join();
  const hit = cache.get(key);
  if (hit) return hit;

  const W = Math.round((100 + PAD * 2) * S), H = Math.round((L + PAD * 2) * S);
  const outline = new Path2D(nailPath(shape, L));
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');

  maskCanvas ||= document.createElement('canvas');
  maskCanvas.width = W; maskCanvas.height = H;
  const m = maskCanvas.getContext('2d', { willReadFrequently: true });
  m.setTransform(S, 0, 0, S, PAD * S, PAD * S); m.fill(outline);
  const out = m.getImageData(0, 0, W, H), px = out.data;
  const art = paintArt(nail, L, S, seed), aw = art.width, ah = art.height;
  const surface = SURFACES[nail.design], isPhoto = photoSwatches.has(nail.design);
  const A = linear(nail.a), B = linear(nail.b), metal = nail.finish === 'chrome', matte = nail.finish === 'matte';
  const sparkle = nail.finish === 'glitter', fade = nail.design === 'glitterfade';

  const top = new Int32Array(W).fill(-1), bottom = new Int32Array(W);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (px[(y * W + x) * 4 + 3] > 127) { if (top[x] < 0) top[x] = y; bottom[x] = y; }

  for (let y = 0; y < H; y++) {
    let l = 0, r = W - 1;
    while (l < W && !px[(y * W + l) * 4 + 3]) l++;
    if (l === W) continue;
    while (!px[(y * W + r) * 4 + 3]) r--;
    const v = y / S - PAD, along = clamp(v / L);
    for (let x = l; x <= r; x++) {
      const o = (y * W + x) * 4, u = x / S - PAD;
      if (!px[o + 3]) continue;
      // Surface direction: a barrel curve across, a gentle arch along, and a rolled gel edge.
      const across = (x - (l + r) / 2) / Math.max(1, (r - l) / 2), body = clamp((u - 50) / 47, -1, 1);
      const eTop = top[x] < 0 ? 0 : (y - top[x]) / S, eBot = top[x] < 0 ? 0 : (bottom[x] - y) / S;
      const eSide = Math.min(x - l, r - x) / S;
      const roll = (d, w) => (1 - clamp(d / w)) ** 2;
      let nx = Math.sin(mix(body, across, 0.45) * 0.98) + Math.sign(across) * roll(eSide, 5) * 0.35;
      let ny = (along - 0.52) * 0.62 + roll(eBot, 7) * 0.55 - roll(eTop, 4) * 0.45;
      nx += (noise(u * 0.045 + seed * 9, v * 0.03) - 0.5) * 0.1;
      ny += (noise(u * 0.04, v * 0.04 + 30 + seed) - 0.5) * 0.08;
      const q = Math.min(1, 0.985 / Math.hypot(nx, ny)); nx *= q; ny *= q;
      const nz = Math.sqrt(1 - nx * nx - ny * ny);

      // A little wobble keeps painted lines from looking machine printed.
      const wob = isPhoto ? 0 : 1.5;
      const ax = clamp(Math.round((u + (noise(u * 0.11, v * 0.11 + seed * 7) - 0.5) * wob) * S), 0, aw - 1);
      const ay = clamp(Math.round((v + (noise(u * 0.11 + 50, v * 0.11) - 0.5) * wob) * S), 0, ah - 1);
      const ao = (ay * aw + ax) * 4;
      let R = (art.data[ao] / 255) ** 2, G = (art.data[ao + 1] / 255) ** 2, Bl = (art.data[ao + 2] / 255) ** 2;
      if (surface) [R, G, Bl] = surface(u, v, L, A, B, seed);

      const light = Math.max(0, nx * -0.46 + ny * -0.42 + nz * 0.78);
      let shade = isPhoto ? 0.72 + light * 0.32 : 0.36 + light * 0.72;
      shade *= mix(0.62, 1, clamp(eBot / 5)) * mix(0.8, 1, clamp(eSide / 3));
      // Past 45 degrees the reflection points behind the nail, away from the lights.
      const rx = Math.abs(nx) > 0.707 ? Math.sign(nx) : 2 * nx * nz, ry = 2 * ny * nz, fres = 0.045 + 0.6 * (1 - nz) ** 4;

      if (metal) {
        // Chrome is nearly all reflection: bright sky, dark horizon, light floor.
        const t = rx + (noise(u * 0.03, v * 0.02 + 8) - 0.5) * 0.22 + ry * 0.16;
        const band = 0.3 + 0.95 * Math.exp(-((t + 0.52) ** 2) / 0.045) + 0.42 * Math.exp(-((t - 0.3) ** 2) / 0.05) + 0.3 * Math.exp(-((t - 0.88) ** 2) / 0.01) - 0.17 * Math.exp(-((t - 0.02) ** 2) / 0.02);
        R = R * band * 1.35 + band ** 3 * 0.24; G = G * band * 1.35 + band ** 3 * 0.24; Bl = Bl * band * 1.35 + band ** 3 * 0.26;
      } else {
        R *= shade; G *= shade; Bl *= shade;
      }
      if (sparkle || fade) {
        const [f, id] = flake(u + seed * 31, v, fade ? 3.1 : 2.5, nx * 0.9 + ny * 0.7);
        const cover = fade ? step(along * 1.25 - 0.18, along * 1.25 + 0.06, id * 0.75 + (1 - along) * 0.45) * step(0.13, 0.3, f) : step(0.13, 0.3, f) * (id > 0.2 ? 0.85 : 0.35);
        const base = fade ? B : [mix(R, 1, 0.22), mix(G, 0.9, 0.2), mix(Bl, 0.92, 0.22)];
        const hue = (id * 13) % 1, k = f * (0.55 + shade * 0.5);
        R = mix(R, base[0] * k * (0.8 + hue * 0.5) + (f > 1.5 ? 0.25 : 0), cover);
        G = mix(G, base[1] * k * (1.2 - hue * 0.35) + (f > 1.5 ? 0.25 : 0), cover);
        Bl = mix(Bl, base[2] * k * (0.85 + Math.abs(hue - 0.5)) + (f > 1.5 ? 0.25 : 0), cover);
      }
      let add;
      if (matte) add = Math.max(0, nx * -0.26 + ny * -0.24 + nz * 0.93) ** 9 * 0.05 + (1 - nz) ** 3 * 0.07 + (hash(x, y) - 0.5) * 0.012;
      else add = room(rx, ry) * (isPhoto ? 0.22 : metal ? 0.5 : 0.56) + fres * 0.3 + Math.max(0, -ry) * 0.018;
      const grain = (hash(x + 7, y) - 0.5) * 0.006;
      px[o] = 255 * Math.sqrt(clamp(R + add + grain)); px[o + 1] = 255 * Math.sqrt(clamp(G + add + grain)); px[o + 2] = 255 * Math.sqrt(clamp(Bl + add * 1.02 + grain));
    }
  }
  m.setTransform(1, 0, 0, 1, 0, 0); m.putImageData(out, 0, 0);
  if (nail.gem) { m.setTransform(S, 0, 0, S, PAD * S, PAD * S); gems(m, L); m.setTransform(1, 0, 0, 1, 0, 0); }
  g.shadowColor = 'rgba(48,14,14,.5)'; g.shadowBlur = 6 * S; g.shadowOffsetX = 2 * S; g.shadowOffsetY = 3 * S;
  g.drawImage(maskCanvas, 0, 0);

  const url = c.toDataURL();
  if (cache.size > 600) cache.delete(cache.keys().next().value);
  cache.set(key, url);
  return url;
}
