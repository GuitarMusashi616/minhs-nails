import { config } from './config.js';
import { esc, nailPath, nailSvg, SHAPES } from './nails.js';
import { deleteDraft, loadCatalog, nailsFor, saveDraft } from './catalog.js';
import { commitCatalog } from './services/github.js';
import * as bookings from './services/bookings.js';
import { clock, longDate } from './schedule.js';
import { money } from './pricing.js';

const $ = (id) => document.getElementById(id);
const form = $('form');
const MAX = 5;
let catalog = [];
let canvas = null; // the resized photo
let marks = []; // { x, y, w, r } in photo pixels
let current = -1;
let drag = null;

form.elements.shape.innerHTML = Object.entries(SHAPES).map(([k, n]) => `<option value="${k}">${n}</option>`).join('');
form.elements.nailLength.innerHTML = Object.entries(config.lengths).map(([k, l]) => `<option value="${k}">${l.name}</option>`).join('');
form.elements.shape.value = 'almond';
form.elements.nailLength.value = 'medium';

async function openPhoto(file) {
  $('error').textContent = '';
  try {
    const img = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const k = Math.min(1, 1600 / Math.max(img.width, img.height));
    canvas = Object.assign(document.createElement('canvas'), { width: Math.round(img.width * k), height: Math.round(img.height * k) });
    // Redrawing the photo also drops hidden metadata such as GPS location.
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
  } catch {
    $('error').textContent = 'This browser could not open that photo. Try a JPG or PNG.';
    return;
  }
  marks = []; current = -1;
  $('photo').innerHTML = `<img alt="Uploaded nail photo" draggable="false" src="${canvas.toDataURL('image/jpeg', 0.85)}"><svg viewBox="0 0 ${canvas.width} ${canvas.height}"></svg>`;
  $('drop').hidden = true;
  $('editor').hidden = false;
  drawMarks();
}

const RATIO = 1.5; // marker height / width
function drawMarks() {
  const svg = $('photo').querySelector('svg');
  if (svg) svg.innerHTML = marks.map((m, i) => `<g class="mk ${i === current ? 'on' : ''}" data-i="${i}" transform="translate(${m.x} ${m.y}) rotate(${m.r}) scale(${m.w / 100}) translate(-50 -75)"><path d="${nailPath('almond', 150)}"/></g>`).join('');
  $('hint').textContent = marks.length ? `${marks.length} of ${MAX} nails marked. Drag, resize and turn each marker so it sits just inside the polish, with no skin showing.` : 'Tap the middle of each nail you want to offer, up to five.';
  $('adjust').hidden = $('removeMark').hidden = current < 0;
  $('add').hidden = marks.length >= MAX;
  if (current >= 0) { $('size').value = (marks[current].w / canvas.width) * 100; $('turn').value = marks[current].r; }
  $('preview').innerHTML = marks.map((m) => `<img alt="Marked nail" src="${cut(m)}" style="width:52px;border-radius:26px 26px 14px 14px">`).join('');
}
function cut(m) {
  const w = 240, h = w * RATIO;
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const g = c.getContext('2d');
  g.fillStyle = '#F4C6CF'; g.fillRect(0, 0, w, h);
  g.translate(w / 2, h / 2); g.scale(w / m.w, w / m.w); g.rotate((-m.r * Math.PI) / 180); g.translate(-m.x, -m.y);
  g.drawImage(canvas, 0, 0);
  g.resetTransform();
  // Outside the marker is usually skin, so stretch the nearest polish out to the edges.
  // That keeps the crop clean on wider shapes such as square.
  const px = g.getImageData(0, 0, w, h);
  const row = new Uint32Array(px.data.buffer);
  const outline = new Path2D(nailPath('almond', 150));
  const inside = (x, y) => g.isPointInPath(outline, ((x / w) * 100 - 50) / 0.9 + 50, ((y / h) * 150 - 75) / 0.9 + 75);
  let firstRow = -1, lastRow = -1;
  for (let y = 0; y < h; y++) {
    let l = 0, r = w - 1;
    while (l < w && !inside(l, y)) l++;
    if (l === w) continue;
    while (!inside(r, y)) r--;
    row.fill(row[y * w + l], y * w, y * w + l);
    row.fill(row[y * w + r], y * w + r + 1, (y + 1) * w);
    if (firstRow < 0) firstRow = y;
    lastRow = y;
  }
  for (let y = 0; y < firstRow; y++) row.copyWithin(y * w, firstRow * w, (firstRow + 1) * w);
  for (let y = lastRow + 1; y < h; y++) row.copyWithin(y * w, lastRow * w, (lastRow + 1) * w);
  g.putImageData(px, 0, 0);
  return c.toDataURL('image/jpeg', 0.85);
}
function addMark(x, y) {
  if (marks.length >= MAX) return;
  const last = marks.at(-1);
  marks.push({ x, y, w: last?.w || canvas.width * 0.08, r: last?.r || 0 });
  current = marks.length - 1;
  drawMarks();
}
const point = (e) => { const b = $('photo').getBoundingClientRect(); return [((e.clientX - b.left) / b.width) * canvas.width, ((e.clientY - b.top) / b.height) * canvas.height]; };
$('photo').addEventListener('pointerdown', (e) => {
  const mk = e.target.closest('.mk');
  if (!mk) return;
  current = +mk.dataset.i;
  const [x, y] = point(e);
  drag = { dx: marks[current].x - x, dy: marks[current].y - y };
  $('photo').setPointerCapture(e.pointerId);
  drawMarks();
});
$('photo').addEventListener('pointermove', (e) => {
  if (!drag) return;
  const [x, y] = point(e);
  marks[current].x = Math.max(0, Math.min(canvas.width, x + drag.dx));
  marks[current].y = Math.max(0, Math.min(canvas.height, y + drag.dy));
  drawMarks();
});
let dragged = false;
for (const t of ['pointerup', 'pointercancel']) $('photo').addEventListener(t, () => { dragged = Boolean(drag); drag = null; });
$('photo').addEventListener('click', (e) => { if (dragged) { dragged = false; return; } addMark(...point(e)); });
$('size').addEventListener('input', (e) => { marks[current].w = (e.target.value / 100) * canvas.width; drawMarks(); });
$('turn').addEventListener('input', (e) => { marks[current].r = +e.target.value; drawMarks(); });
$('add').addEventListener('click', () => addMark(canvas.width / 2, canvas.height / 2));
$('removeMark').addEventListener('click', () => { marks.splice(current, 1); current = marks.length - 1; drawMarks(); });
$('swap').addEventListener('click', () => $('file').click());
$('file').addEventListener('change', (e) => { if (e.target.files[0]) openPhoto(e.target.files[0]); e.target.value = ''; });
for (const t of ['dragover', 'dragleave', 'drop']) $('drop').addEventListener(t, (e) => {
  e.preventDefault();
  $('drop').classList.toggle('over', t === 'dragover');
  if (t === 'drop' && e.dataTransfer.files[0]) openPhoto(e.dataTransfer.files[0]);
});

async function averageColor(src) {
  const img = new Image(); img.src = src; await img.decode();
  const g = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.drawImage(img, img.width * 0.25, img.height * 0.25, img.width * 0.5, img.height * 0.5, 0, 0, 1, 1);
  return '#' + [...g.getImageData(0, 0, 1, 1).data].slice(0, 3).map((n) => n.toString(16).padStart(2, '0')).join('');
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = form.elements, error = $('error');
  error.textContent = '';
  if (!canvas) { error.textContent = 'Choose a photo first.'; return; }
  if (!marks.length) { error.textContent = 'Mark at least one nail on the photo.'; return; }
  const names = { name: 'a design name', theme: 'a theme', price: 'a price from 0 to 200', minutes: 'minutes from 0 to 120' };
  for (const k of Object.keys(names)) {
    if (k === 'name' || k === 'theme') f[k].value = f[k].value.trim();
    if (!f[k].checkValidity()) { error.textContent = `Enter ${names[k]}.`; f[k].focus(); return; }
  }
  const swatches = marks.map(cut);
  const slug = f.name.value.normalize('NFD').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'design';
  try {
    await saveDraft({
      id: `${slug}-${Date.now().toString(36)}`, name: f.name.value, theme: f.theme.value, description: f.description.value.trim(),
      shape: f.shape.value, length: f.nailLength.value, price: +f.price.value, minutes: +f.minutes.value,
      photo: canvas.toDataURL('image/jpeg', 0.82), swatches, colors: await Promise.all(swatches.slice(0, 2).map(averageColor)),
    });
  } catch { error.textContent = 'This device could not save the draft. Check that the browser has free storage.'; return; }
  form.reset(); f.shape.value = 'almond'; f.nailLength.value = 'medium';
  canvas = null; marks = []; current = -1;
  $('photo').innerHTML = ''; $('preview').innerHTML = '';
  $('editor').hidden = true; $('drop').hidden = false;
  await refresh();
  $('status').textContent = 'Draft saved. Publish when you are ready.';
  $('list').scrollIntoView({ block: 'center' });
});

async function refresh() {
  try { catalog = await loadCatalog(); } catch (err) { $('status').textContent = err.message; }
  $('themeList').innerHTML = [...new Set(catalog.map((d) => d.theme))].map((t) => `<option value="${esc(t)}">`).join('');
  $('list').innerHTML = catalog.map((d) => `<div class="item">${d.photo ? `<img src="${esc(d.photo)}" alt="">` : `<span class="ph">${nailSvg(nailsFor(d)[1], d.shape, 'short')}</span>`}<div><b>${esc(d.name)}</b><small>${esc(d.theme)}, ${d.draft ? 'draft on this device' : d.sample ? 'sample on the website' : 'on the website'}</small></div><button type="button" class="link" data-remove="${esc(d.id)}">${d.draft ? 'Delete draft' : 'Remove from website'}</button></div>`).join('');
  const drafts = catalog.filter((d) => d.draft).length;
  $('publishBtn').disabled = !drafts;
  $('publishBtn').textContent = drafts ? `Publish ${drafts} draft${drafts > 1 ? 's' : ''}` : 'No drafts to publish';
}

const needToken = () => { const t = $('token').value.trim(); if (!t) { $('status').textContent = 'Enter your GitHub access token first.'; $('token').focus(); } return t; };

$('list').addEventListener('click', async (e) => {
  const id = e.target.dataset?.remove;
  if (!id) return;
  const d = catalog.find((x) => x.id === id);
  if (d.draft) {
    if (confirm(`Delete the draft "${d.name}"?`)) { await deleteDraft(id); await refresh(); }
    return;
  }
  const token = needToken();
  if (!token || !confirm(`Remove "${d.name}" from the public website?`)) return;
  e.target.disabled = true;
  $('status').textContent = 'Removing…';
  try {
    await commitCatalog({ ...config.github, token, message: `Remove design: ${d.name}`, remove: d.files, change: (c) => ({ ...c, designs: c.designs.filter((x) => x.id !== id) }) });
    e.target.closest('.item').remove();
    $('status').textContent = `Removed ${d.name}. The website updates in a couple of minutes.`;
  } catch (err) { e.target.disabled = false; $('status').textContent = err.message; }
});

$('publish').addEventListener('submit', async (e) => {
  e.preventDefault();
  const token = needToken();
  const drafts = catalog.filter((d) => d.draft);
  if (!token || !drafts.length) return;
  $('publishBtn').disabled = true;
  $('status').textContent = 'Publishing…';
  const files = [];
  const put = (path, dataUrl) => { files.push({ path, base64: dataUrl.split(',')[1] }); return path; };
  const entries = drafts.map(({ draft, ...d }) => ({ ...d, photo: put(`catalog/photos/${d.id}.jpg`, d.photo), swatches: d.swatches.map((s, i) => put(`catalog/photos/${d.id}-${i + 1}.jpg`, s)) }));
  try {
    const ids = new Set(entries.map((d) => d.id));
    await commitCatalog({ ...config.github, token, files, message: `Add design${entries.length > 1 ? 's' : ''}: ${entries.map((d) => d.name).join(', ')}`, change: (c) => ({ ...c, designs: [...entries, ...c.designs.filter((x) => !ids.has(x.id))] }) });
    $('status').textContent = 'Published. The website updates in a couple of minutes, and the drafts here clear themselves once it does.';
    $('publishBtn').textContent = 'Published';
  } catch (err) { $('status').textContent = err.message; $('publishBtn').disabled = false; }
});

async function drawBookings() {
  const list = (await bookings.listBookings()).sort((a, b) => a.date.localeCompare(b.date) || a.start - b.start);
  $('bookings').innerHTML = list.map((b) => `<div class="item"><div style="flex:1"><b>${esc(b.customer.name)}${b.customer.child ? ` for ${esc(b.customer.child)}` : ''}</b><small>${longDate(b.date)}, ${clock(b.start)} to ${clock(b.start + b.minutes)}. Estimate ${money(b.price)}.</small><small>${esc(b.customer.phone)}, ${esc(b.customer.email)}${b.customer.notes ? `. ${esc(b.customer.notes)}` : ''}</small></div><div class="row" style="gap:4px;align-items:flex-end">${b.design.nails.map((n) => nailSvg(n, b.design.shape, 'short').replace('class="nail"', 'class="nail" width="22"')).join('')}</div><button type="button" class="link" data-cancel="${esc(b.id)}">Delete</button></div>`).join('') || '<p class="hint">No test bookings yet.</p>';
}
$('bookings').addEventListener('click', async (e) => { const id = e.target.dataset?.cancel; if (id && confirm('Delete this test booking?')) { await bookings.cancel(id); drawBookings(); } });

await refresh();
await drawBookings();
