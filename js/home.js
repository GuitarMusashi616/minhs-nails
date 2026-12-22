// Draws the art on the directory page. The links work without it.
import { handSvg } from './nails.js';
import { loadCatalog, nailsFor } from './catalog.js';
import { atelierSets, kidsSets } from './collections.js';
import { friendSvg } from './friends.js';
import { mountPolicies } from './policies.js';
import { $ } from './ui.js';

mountPolicies();
const hand = (set, skin) => handSvg({ ...set, skin, nails: nailsFor(set) }, 1, new Set(), { sharp: 1.6, still: true, label: `Hand wearing the ${set.name} set` });
$('kidsArt').innerHTML = kidsSets[0].nails.map((n, f) => friendSvg(n, f, false, 190)).join('');
$('atelierArt').innerHTML = hand(atelierSets[2], 1);
try {
  const [first] = (await loadCatalog()).filter((d) => !d.draft);
  if (first) $('originalArt').innerHTML = hand(first, 3);
} catch (err) { console.error(err); }
