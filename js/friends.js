// The finger friends: five little characters, each wearing a real nail preview.
import { nailImage, nailPath } from './nails.js';

const INK = '#35185A';
const BODY = ['#FF7DB8', '#4FC0F8', '#5BD08A', '#A98BFF', '#FF9A52'];
const TALL = [172, 206, 230, 212, 168];
const eye = (x, y) => `<g class="eye"><circle cx="${x}" cy="${y}" r="6.5" fill="${INK}"/><circle cx="${x + 2}" cy="${y - 2.5}" r="2.2" fill="#fff"/></g>`;
const wink = (x, y) => `<path d="M${x - 7} ${y + 1}q7-8 14 0" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;
const smile = '<path d="M49 122q11 13 22 0" fill="none" stroke="#35185A" stroke-width="4" stroke-linecap="round"/>';
const laugh = '<path d="M47 121h26q-1 17-13 17t-13-17Z" fill="#35185A"/><path d="M53 134q7-6 14 0-7 6-14 0Z" fill="#FF6F8F"/>';
const wow = '<ellipse cx="60" cy="128" rx="6" ry="7.5" fill="#35185A"/>';
const FACE = [eye(41, 108) + eye(79, 108) + smile, eye(41, 108) + wink(79, 108) + laugh, eye(41, 108) + eye(79, 108) + laugh, eye(41, 108) + eye(79, 108) + wow, wink(41, 108) + wink(79, 108) + smile];

export const friendSvg = (nail, f, selected = false, extra = 0) => {
  const h = TALL[f] + extra;
  return `<svg class="friend" viewBox="0 -10 120 ${h + 10}" aria-hidden="true"><path d="M8 ${h + 5}V62a52 52 0 0 1 104 0V${h + 5}Z" fill="${BODY[f]}"/>
    <g transform="translate(30 0) scale(.6)">${selected ? `<path d="${nailPath('round', 122)}" fill="none" stroke="${INK}" stroke-width="16"/>` : ''}${nailImage(nail, 'round', 'short', 2, f)}</g>
    <circle cx="28" cy="121" r="8" fill="#fff" opacity=".4"/><circle cx="92" cy="121" r="8" fill="#fff" opacity=".4"/>${FACE[f]}</svg>`;
};
