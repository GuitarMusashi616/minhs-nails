// The catalogue = published designs (catalog/designs.json) + drafts saved on this device.
import { photoSwatches } from './nails.js';

// Pages live in different folders, so catalogue paths are resolved from the site root.
const fromRoot = (path) => new URL(`../${path}`, import.meta.url).href;

function db(mode, run) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('nbm', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('drafts', { keyPath: 'id' });
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const tx = open.result.transaction('drafts', mode);
      const req = run(tx.objectStore('drafts'));
      tx.oncomplete = () => { open.result.close(); resolve(req.result); };
      tx.onerror = tx.onabort = () => { open.result.close(); reject(tx.error); };
    };
  });
}
export const saveDraft = (d) => db('readwrite', (s) => s.put(d));
export const deleteDraft = (id) => db('readwrite', (s) => s.delete(id));
const listDrafts = () => db('readonly', (s) => s.getAll()).catch(() => []);

export async function loadCatalog() {
  const [published, drafts] = await Promise.all([
    fetch(fromRoot('catalog/designs.json'), { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error('Could not load the designs.'); return r.json(); }),
    listDrafts(),
  ]);
  const live = new Set(published.designs.map((d) => d.id));
  // Once a published draft shows up on the live site, the local copy is no longer needed.
  await Promise.all(drafts.filter((d) => live.has(d.id)).map((d) => deleteDraft(d.id).catch(() => {})));
  const all = [...drafts.filter((d) => !live.has(d.id)).map((d) => ({ ...d, draft: true })), ...published.designs.map((d) => ({ ...d, files: [d.photo, ...(d.swatches || [])].filter(Boolean), ...(d.photo && { photo: fromRoot(d.photo) }), ...(d.swatches && { swatches: d.swatches.map(fromRoot) }) }))];
  photoSwatches.clear();
  for (const d of all) (d.swatches || []).forEach((src, i) => photoSwatches.set(`photo:${d.id}:${i}`, {
    name: d.swatches.length > 1 ? `${d.name} ${i + 1}` : d.name, src, price: d.price ?? 6, minutes: d.minutes ?? 8, photo: true,
  }));
  // Nails are drawn on canvas, so photo swatches must be loaded before the first render.
  await Promise.all([...photoSwatches.values()].map(async (p) => {
    const img = new Image();
    img.src = p.src;
    try { await img.decode(); p.img = img; } catch { console.warn(`Could not load ${p.name}`); }
  }));
  return all;
}

/** Ten nails (left thumb to pinky, then right thumb to pinky) for a catalogue set. */
export function nailsFor(set) {
  if (set.swatches?.length) {
    return Array.from({ length: 10 }, (_, i) => ({ design: `photo:${set.id}:${(i % 5) % set.swatches.length}`, a: set.colors?.[0] || '#F4C6CF', b: set.colors?.[1] || '#FFFFFF', finish: 'gloss' }));
  }
  return Array.from({ length: 10 }, (_, i) => ({ finish: 'gloss', ...set.nails[i % set.nails.length] }));
}
