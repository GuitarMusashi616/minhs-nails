import { config } from './config.js';
import { designInfo, SHAPES } from './nails.js';

export const money = (n) => `$${Number.isInteger(n) ? n : n.toFixed(2)}`;
export const duration = (min) => {
  const h = Math.floor(min / 60), m = min % 60;
  return [h && `${h} hr`, m && `${m} min`].filter(Boolean).join(' ') || '0 min';
};

export function estimate(design) {
  const { lengths, finishes, gem, removal } = config;
  const base = design.service === 'kids' ? config.kidsBase : config.base;
  const len = lengths[design.length];
  const lines = [{ label: `${base.name}, ${len.name.toLowerCase()} ${SHAPES[design.shape].toLowerCase()}`, price: base.price + len.price, minutes: base.minutes + len.minutes }];
  const groups = new Map();
  const add = (label, item) => {
    if (!item.price && !item.minutes) return;
    const g = groups.get(label) || { label, count: 0, price: 0, minutes: 0 };
    g.count++; g.price += item.price; g.minutes += item.minutes;
    groups.set(label, g);
  };
  for (const n of design.nails) {
    const info = designInfo(n.design);
    add(info.name, info);
    const finish = finishes[n.finish] || finishes.gloss;
    add(`${finish.name} finish`, finish);
    if (n.gem) add(gem.name, gem);
  }
  for (const g of groups.values()) lines.push({ ...g, label: `${g.label} × ${g.count}` });
  if (design.removal) lines.push({ label: 'Removal of current set', price: removal.price, minutes: removal.minutes });

  const price = lines.reduce((s, l) => s + l.price, 0);
  const minutes = Math.ceil(lines.reduce((s, l) => s + l.minutes, 0) / 15) * 15;
  return { lines, price, minutes, deposit: Math.round(price * config.depositRate) };
}
