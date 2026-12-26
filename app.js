{
const KAT = {museum:'Museen', kirche:'Kirchen', bildung:'Bildung', treff:'Treffpunkte', theater:'Theater', rathaus:'Rathäuser', bibliothek:'Bibliotheken', platz:'Plätze', siedlung:'Siedlungen', industrie:'Industrie'};
const FARBE = {museum:'#D4441A', kirche:'#7A3E9D', bildung:'#2B6CB0', treff:'#C98A12', theater:'#B83A15', rathaus:'#2F7D4F', bibliothek:'#2F7D4F', platz:'#5B8C2A', siedlung:'#6B675F', industrie:'#444'};
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const leer = v => !v || v === '?';
let B = [], kat = '', pos = null, map = null, mineMarker = null;

const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};
let merk = new Set(store.get('offen.merk', []));

function dist(a, b) {
  const R = 6371, r = x => x * Math.PI / 180;
  const dLa = r(b.lat - a.lat), dLo = r(b.lon - a.lon);
  const h = Math.sin(dLa / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLo / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
const km = d => d < 1 ? Math.round(d * 1000) + ' m' : d.toFixed(d < 10 ? 1 : 0).replace('.', ',') + ' km';
const offen = b => /^Öffentlich/.test(b.zugang);

function card(b) {
  const img = b.photo
    ? `<img class="ph" src="${esc(b.photo)}" alt="" loading="lazy" onerror="this.outerHTML='<span class=&quot;ph leer&quot;>Foto lädt nicht</span>'">`
    : `<span class="ph leer">noch kein Foto</span>`;
  const d = pos ? ` · ${km(dist(pos, b))}` : '';
  return `<li><a class="card" href="#bau-${esc(b.id)}">${img}<span>
    <b>${esc(b.name)}</b>
    <small>${esc(b.ort)}${d} · ${esc(b.architektur)}</small>
    <span class="pill ${offen(b) ? 'o' : ''}">${esc(b.zugang)}</span></span></a></li>`;
}

function renderListe() {
  const q = $('q').value.trim().toLowerCase();
  let L = B.filter(b => (!kat || b.kat === kat) && (!$('nurOffen').checked || offen(b)) &&
    (!q || [b.name, b.ort, b.architektur].join(' ').toLowerCase().includes(q)));
  if (pos) L = L.slice().sort((a, b) => dist(pos, a) - dist(pos, b));
  $('count').textContent = `${L.length} Bauten`;
  $('list').innerHTML = L.map(card).join('');
}

function renderChips() {
  const ks = Object.keys(KAT).filter(k => B.some(b => b.kat === k));
  $('chips').innerHTML = [['', 'Alle'], ...ks.map(k => [k, KAT[k]])]
    .map(([k, l]) => `<button data-k="${k}" aria-pressed="${k === kat}">${l}</button>`).join('');
}

function renderMerk() {
  const L = B.filter(b => merk.has(b.id));
  $('merkLeer').hidden = L.length > 0;
  $('merk').innerHTML = L.map(card).join('');
}

function routeLinks(b) {
  const ll = `${b.lat},${b.lon}`;
  return `<a class="btn pri" href="https://www.google.com/maps/dir/?api=1&destination=${ll}" target="_blank" rel="noopener">Route (Google Maps)</a>
    <a class="btn" href="https://maps.apple.com/?daddr=${ll}" target="_blank" rel="noopener">Apple Karten</a>`;
}

function renderBau(id) {
  const b = B.find(x => x.id === id);
  if (!b) { location.hash = '#liste'; return; }
  const f = (l, v) => leer(v) ? '' : `<div><dt>${l}</dt><dd>${esc(v)}</dd></div>`;
  const facts = [f('Ort', b.ort), f('Eröffnung', b.eroeffnung), f('Bauzeit', b.bauzeit), f('Fläche', b.flaeche), f('Bauherr', b.bauherr), f('Architektur', b.architektur)].join('');
  const preise = (b.preise || []).map(([v, p]) => `<li>${esc(v)}: ${esc(p)}</li>`).join('');
  const d = pos ? ` · ${km(dist(pos, b))} entfernt` : '';
  const foto = b.photo
    ? `<img src="${esc(b.photo)}" alt="${esc(b.name)}" onerror="this.outerHTML='<div class=&quot;leer&quot;>Foto lädt gerade nicht</div>'"><p class="credit">${esc(b.credit)}${b.fotoSeite ? ` · <a href="${esc(b.fotoSeite)}" target="_blank" rel="noopener">Bildquelle</a>` : ''}</p>`
    : `<div class="leer">Noch kein Foto vorhanden</div>`;
  $('v-bau').innerHTML = `
    <a class="back" href="javascript:history.back()">← Zurück</a>
    <div class="hero">${foto}</div>
    <h1>${esc(b.name)}</h1>
    <p class="lead">${esc(KAT[b.kat] || '')} · ${esc(b.ort)}${d}</p>
    <span class="pill ${offen(b) ? 'o' : ''}">${esc(b.zugang)}</span>
    <div class="acts">${routeLinks(b)}
      <button class="btn" id="teilen">Teilen</button>
      <button class="btn" id="merkBtn" aria-pressed="${merk.has(b.id)}">${merk.has(b.id) ? 'Gemerkt ✓' : 'Merken'}</button></div>
    ${leer(b.text) ? '' : `<p>${esc(b.text)}</p>`}
    <div class="box"><h3>Besuch</h3>
      ${leer(b.zugangText) ? '' : `<div>${esc(b.zugangText)}</div>`}
      ${leer(b.oeffnung) ? '<div class="hinweis">Öffnungszeiten noch nicht geprüft. Bitte vor dem Besuch beim Haus nachsehen.</div>' : `<div><b>Öffnungszeiten:</b> ${esc(b.oeffnung)}</div>`}
      ${leer(b.adresse) ? '' : `<div class="hinweis">${esc(b.adresse)}</div>`}</div>
    <dl class="facts">${facts}</dl>
    ${preise ? `<div class="box"><h3>Auszeichnungen</h3><ul class="preise">${preise}</ul></div>` : ''}
    ${leer(b.quellen) ? '' : `<p class="hinweis">Quellen: ${esc(b.quellen)}</p>`}`;
  $('teilen').onclick = async () => {
    const url = location.href.split('#')[0] + '#bau-' + b.id;
    try {
      if (navigator.share) await navigator.share({title: b.name, text: `${b.name}, ${b.ort}`, url});
      else { await navigator.clipboard.writeText(url); $('teilen').textContent = 'Link kopiert'; }
    } catch {}
  };
  $('merkBtn').onclick = () => {
    merk.has(b.id) ? merk.delete(b.id) : merk.add(b.id);
    store.set('offen.merk', [...merk]);
    renderBau(id);
  };
  window.scrollTo(0, 0);
}

function initMap() {
  if (map || !window.L) return;
  map = L.map('map', {zoomControl: true});
  map.fitBounds(B.map(b => [b.lat, b.lon]), {padding: [24, 24]});
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom: 19, attribution: '© OpenStreetMap-Mitwirkende'}).addTo(map);
  for (const b of B) {
    L.circleMarker([b.lat, b.lon], {radius: 8, color: '#fff', weight: 2, fillColor: FARBE[b.kat] || '#D4441A', fillOpacity: 1})
      .bindPopup(`<b>${esc(b.name)}</b><br>${esc(b.ort)}<br><a href="#bau-${esc(b.id)}">Steckbrief öffnen</a>`)
      .addTo(map);
  }
  if (pos) showMine();
}
function showMine() {
  if (!map || !pos) return;
  const icon = L.divIcon({className: '', html: '<div class="mine"></div>', iconSize: [22, 22]});
  mineMarker ? mineMarker.setLatLng([pos.lat, pos.lon]) : (mineMarker = L.marker([pos.lat, pos.lon], {icon}).addTo(map));
}

function route() {
  const h = location.hash.slice(1) || 'liste';
  const v = h.startsWith('bau-') ? 'bau' : (['liste', 'karte', 'merkliste'].includes(h) ? h : 'liste');
  for (const s of document.querySelectorAll('.view')) s.hidden = s.id !== 'v-' + v;
  for (const a of document.querySelectorAll('.tabs a')) { if (a.dataset.v === v) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }
  if (v === 'bau') renderBau(h.slice(4));
  if (v === 'karte') { initMap(); setTimeout(() => map && map.invalidateSize(), 50); }
  if (v === 'merkliste') renderMerk();
}

$('q').addEventListener('input', renderListe);
$('nurOffen').addEventListener('change', renderListe);
$('chips').addEventListener('click', e => {
  const k = e.target.closest('button')?.dataset.k;
  if (k === undefined) return;
  kat = k; renderChips(); renderListe();
});
$('nah').addEventListener('click', () => {
  if (!navigator.geolocation) { $('nah').textContent = 'Standort nicht verfügbar'; return; }
  $('nah').textContent = 'Suche Standort …';
  navigator.geolocation.getCurrentPosition(p => {
    pos = {lat: p.coords.latitude, lon: p.coords.longitude};
    $('nah').textContent = 'Nach Entfernung sortiert';
    renderListe(); showMine();
  }, () => { $('nah').textContent = 'Standort nicht freigegeben'; }, {enableHighAccuracy: true, timeout: 10000});
});
addEventListener('hashchange', route);

fetch('bauten.json').then(r => r.json()).then(d => {
  B = d.sort((a, b) => a.name.localeCompare(b.name, 'de'));
  renderChips(); renderListe(); route();
}).catch(() => { $('count').textContent = 'Daten konnten nicht geladen werden.'; });

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}
