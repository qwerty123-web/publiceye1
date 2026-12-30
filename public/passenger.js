/* Passenger screens. No account is needed to take a ride. */
'use strict';
const byId = id => B.places.find(p => p.id === id);
const minePhone = () => (B.me && B.me.role === 'passenger' ? B.me.phone : keep('phone')) || '';
/* A ride in progress, or one that found no auto in the last 2 hours (to try again). Older ones are history. */
const activeRide = l => l.find(t => ['requested', 'accepted', 'started', 'far_ask', 'pooling'].includes(t.status) || (t.status === 'no_driver' && Date.now() - t.at < 2 * 36e5));
const passengerOnly = () => !B.me || B.me.role === 'passenger';
const callLink = (n, label, c) => h`<a class="btn ${c || 'bad'}" href="tel:${n}">${ic('phone')}${label || T('Emergency')} ${n}</a>`;

VIEWS.home = {
  title: 'Book', async load(arg) {
    const s = S.home, list = passengerOnly() ? await api('trips', { tickets: tickets() }) : []; let q = null, qerr = '';
    if (s.from && s.to) try { q = await api('quote', { from: s.from, to: s.to, stops: s.stops, luggage: s.luggage }); } catch (e) { qerr = e.message; }
    const auto = s.auto ? await api('verify', { token: s.auto }).catch(() => null) : null, fav = B.me && B.me.role === 'passenger' ? await api('myFavourite') : null, favRides = !s.to && isPassenger() ? (await api('favs').catch(() => ({ rides: [] }))).rides : localRides(), hires = isPassenger() && !s.to ? await api('hires').catch(() => []) : []; return { hires, live: activeRide(list), q, qerr, auto, fav, favRides };
  },
  html({ live, q, qerr, auto, fav, favRides, hires }) {
    const s = S.home, pl = sel => [[T('Inside Shivamogga'), false], [T('Outside the city'), true]].map(([label, out]) => h`<optgroup label="${label}">${options(B.places.filter(p => p.outside === out).map(p => [p.id, nm(p)]), sel)}</optgroup>`), gps = typeof s.from === 'object', pick = !!s.picking, target = s.picking === true || !s.picking ? 'from' : s.picking, onStop = isStop(target);
    const canGps = MODE === 'server' && !!navigator.geolocation;
    return h`<div class="ride">
    <div id="map" class="ride-map" aria-label="${T('Map of auto stands')}"></div>
    ${pick ? h`<div class="pin ${onStop ? 'stop' : target}" id="pin" aria-hidden="true"><span>${onStop ? T('Stop here') : target === 'to' ? T('Drop here') : T('Pickup here')}</span><i></i></div>` : ''}
    <section class="sheet" id="sheet">${canGps ? h`<button type="button" class="fab" data-do="gps" data-arg="from" aria-label="${T('Use my location')}">${ic('gps')}</button>` : ''}<span class="grip" aria-hidden="true"></span>
      <h1 class="sr">${T('Where do you want to go?')}</h1>
      ${live ? h`<a class="warn good row" style="text-decoration:none" href="#trip-${live.ticket}"><b class="grow">${T('You have a ride now')}: ${nm(live.from)} → ${nm(live.to)}</b><span class="btn sm">${T('Open')}</span></a>` : ''}
      ${auto && auto.status === 'active' ? h`<div class="band"><div class="row wrap">${face(auto.photo, 's')}<div class="grow"><b>${T('Ride with this auto')}</b><br>${auto.name}</div>${plate(auto.reg, 1)}<button class="link" data-do="dropAuto">${T('Choose any auto')}</button></div></div>` : ''}
      <form class="stack" data-do="book" id="book-form">
      ${pick ? h`${onStop ? h`<div class="fromto">${fieldBtn(target)}</div>` : h`<div class="fromto">${fieldBtn('from')}<button type="button" class="swap" data-do="swap" aria-label="${T('Swap from and to')}">${ic('swap')}</button>${fieldBtn('to')}</div>`}
        <p class="hint">${onStop ? T('Move the map to set your stop') : target === 'to' ? T('Move the map to set your drop') : T('Move the map to set your pickup')}</p>
        <button type="button" class="btn go wide" data-do="pickDone">${onStop ? T('Confirm stop') : target === 'to' ? T('Confirm drop') : T('Confirm pickup')}</button>${onStop ? h`<button type="button" class="btn line wide" data-do="dropStop" data-arg="${target.slice(4)}">${T('Go without this stop')}</button>` : ''}`
      : !s.to ? whereSheet(fav, favRides, hires) : rideSheet(q, qerr)}
      </form>
        </section></div>`;
  },
  after({ q }) {
    if (!S.home.locTried && passengerOnly() && navigator.geolocation && navigator.permissions && window.isSecureContext) { S.home.locTried = 1; navigator.permissions.query({ name: 'geolocation' }).then(x => { if (x.state === 'granted' && !S.home.fromKind && !S.home.to) DO.gps('from', true); }).catch(() => { }); }
    const el = document.getElementById('map'), sheet = document.getElementById('sheet'), pin = document.getElementById('pin'), s = S.home; if (!el || !window.L) return;
    /* The part of the map that is not covered by the header, the menu or the sheet. */
    const wide = desk(), hdr = Math.round(mainEl.getBoundingClientRect().top + scrollY); document.documentElement.style.setProperty('--hdr', hdr + 'px');
    if (!wide) sheet.style.marginTop = Math.round(Math.max(190, innerHeight * .6 - hdr)) + 'px';
    const head = document.getElementById('top').getBoundingClientRect().bottom, r = sheet.getBoundingClientRect();
    const pad = wide ? [r.right, head, 0, 0] : [0, head, 0, Math.max(0, innerHeight - (r.top + scrollY))];
    const P = L.point((pad[0] + innerWidth - pad[2]) / 2, (pad[1] + innerHeight - pad[3]) / 2), o = { pad, wheel: true, zoom: wide ? 'bottomright' : null };
    const autos = m => { for (const st of B.stands) for (let i = 0, n = Math.min(4, st.free); i < n; i++) { const a = (i / n + st.lat * 37 % 1) * 2 * Math.PI, d = .0011 + .0003 * (i % 2); L.marker([st.lat + d * Math.sin(a), st.lng + d * Math.cos(a)], { icon: L.divIcon({ className: 'car', html: h`<i style="transform:rotate(${Math.round(a * 57.3 + 90)}deg)">${CAR}</i>`.__h, iconSize: [26, 26] }), interactive: false, keyboard: false }).addTo(m); } };
    if (!s.picking && !s.to) { const m = drawMap(el, [...standPins(st => { S.home.from = st.place; S.home.fromKind = null; show(true); }), { ...(typeof s.from === 'object' ? s.from : byId(s.from) || byId('bus-stand')), text: nameOf('from') || T('From'), color: '#1b9a5c' }], null, { ...o, view: [spotOf(s.from), s.z || 15] }); autos(m); m.panBy([m.getSize().x / 2 - P.x, m.getSize().y / 2 - P.y], { animate: false }); return; }
    if (s.picking) {
      const tg = s.picking === true ? 'from' : s.picking, start = getV(tg) || s.from;
      const m = drawMap(el, standPins(st => { setV(tg, st.place); if (tg === 'from') S.home.fromKind = null; show(true); }), null, { ...o, view: [spotOf(start), s.z || 15] }); autos(m);
      m.panBy([m.getSize().x / 2 - P.x, m.getSize().y / 2 - P.y], { animate: false }); pin.style.left = P.x + 'px'; pin.style.top = P.y + 'px';
      let ready = false; setTimeout(() => { ready = true; }, 400);
      /* The point under the pin becomes the pickup or the drop. Close to a listed place, it snaps to that place. */
      const here = () => { if ((s.picking === true ? 'from' : s.picking) !== tg) return; const ll = m.containerPointToLatLng(P), me = { lat: +ll.lat.toFixed(5), lng: +ll.lng.toFixed(5) }, [near, k] = nearest(me), named = { ...me, en: 'Near ' + near.en, kn: near.kn + ' ಹತ್ತಿರ' }, others = usedBy(tg);
        s.z = m.getZoom(); let v = k < .25 ? near.id : named; if (others.includes(v)) v = named; setV(tg, v); s[tg + 'Kind'] = 'pin'; setBox(tg); };
      m.on('movestart', () => pin.classList.add('lift'));
      m.on('moveend', () => { pin.classList.remove('lift'); if (ready) here(); });
      m.on('click', e => m.panBy(m.latLngToContainerPoint(e.latlng).subtract(P)));
      return;
    }
    const a = [q.from.lat, q.from.lng], b = [q.to.lat, q.to.lng];
    autos(drawMap(el, tripPins(q), q.tooFar && !q.stops.length ? [a, b] : routeLine(q), { ...o, lineColor: q.tooFar ? '#b9251b' : null }));
  },
};
const CAR = raw('<svg viewBox="0 0 26 26" aria-hidden="true"><circle cx="13" cy="13" r="6" fill="#14231b" stroke="#fff" stroke-width="2.5"/></svg>');
const spotOf = v => { const p = typeof v === 'object' ? v : byId(v) || byId('bus-stand'); return [p.lat, p.lng]; };
const nearest = me => { let near = null, best = 1e9; for (const x of B.places) { const d = CORE.km(me, x); if (d < best) { best = d; near = x; } } return [near, best]; };
/* The trip being planned: pickup, up to two stops, drop. Their keys are from, stop0, stop1 and to. */
const isStop = k => /^stop\d$/.test(k), homeStops = () => S.home.stops || (S.home.stops = []);
const getV = k => isStop(k) ? homeStops()[+k[4]] : S.home[k], setV = (k, v) => { if (isStop(k)) homeStops()[+k[4]] = v; else S.home[k] = v; };
const planKeys = () => ['from', ...homeStops().map((x, i) => 'stop' + i), 'to'], usedBy = k => planKeys().filter(x => x !== k).map(getV).filter(Boolean);
const nameOf = k => { const s = S.home, v = getV(k); if (!v) return ''; if (typeof v !== 'object') return nm(byId(v)); if (v.poi) return nm(v); return (k === 'from' ? s.fromKind !== 'pin' : k === 'to' && s.toKind === 'gps') ? T('My location') : T('Pin on map') + ' · ' + T('near {place}').replace('{place}', nm(nearest(v)[0])); };
const fromName = () => nameOf('from');
/* Rapido-style search: tapping From or To opens a full screen with both ends, quick actions,
   recent places and every known place with its distance. Only known places or map points can be chosen,
   so the fixed fare, the 10 km limit and the far pickup rules all still apply after choosing. */
const fieldBtn = k => { const v = nameOf(k); return h`<div class="f ${k === 'from' ? 'up' : isStop(k) ? 'mid' : 'down'}"><span class="lbl">${k === 'from' ? T('From') : isStop(k) ? T('Stop') : T('To')}</span><button type="button" class="field ${v ? '' : 'blank'}" id="${k}-q" data-open="${k}">${v || (k === 'to' ? T('Where to?') : T('Search a place'))}</button></div>`; };
const setBox = k => { const q = document.getElementById(k + '-q'); if (q) { const v = nameOf(k); q.textContent = v || (k === 'to' ? T('Where to?') : T('Search a place')); q.classList.toggle('blank', !v); } };
const flat = x => String(x || '').toLowerCase().normalize('NFC').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
const findPlaces = q => { const w = flat(q); if (!w) return B.places; return B.places.map(p => { const names = [p.en, p.kn].map(flat), hit = names.some(n => n.startsWith(w)) ? 0 : names.some(n => n.split(' ').some(x => x.startsWith(w))) ? 1 : names.some(n => n.includes(w)) ? 2 : 9; return [p, hit]; }).filter(x => x[1] < 9).sort((a, b) => a[1] - b[1]).map(x => x[0]); };
const same = (a, b) => typeof a === 'string' || typeof b === 'string' ? a === b : !!a && !!b && a.lat === b.lat && a.lng === b.lng;
const recent = () => (keep('recent') || []).filter(x => typeof x === 'string' ? byId(x) : x && isFinite(x.lat) && x.poi);
const addRecent = v => { if (typeof v === 'string' ? byId(v) : v && v.poi) keep('recent', [v, ...recent().filter(x => !same(x, v))].slice(0, 5)); };
/* Hotels, shops, hospitals, temples, banks and areas from OpenStreetMap (public/pois.js), searched on the phone itself. */
const KIND = { hotel: 'Hotel', food: 'Restaurant', hospital: 'Hospital', clinic: 'Clinic', pharmacy: 'Pharmacy', bank: 'Bank', atm: 'ATM', temple: 'Temple', mosque: 'Mosque', church: 'Church', jain: 'Jain temple', worship: 'Place of worship', college: 'College', school: 'School', fuel: 'Petrol pump', bus: 'Bus station', market: 'Market', cinema: 'Cinema', park: 'Park', sports: 'Sports ground', govt: 'Government office', office: 'Office', shop: 'Shop', village: 'Village', area: 'Area', sight: 'Sight', place: 'Place' };
const POI = (self.POIS || []).map(a => ({ en: a[0], kn: a[1] || a[0], lat: a[2], lng: a[3], poi: a[4] }));
const findPois = (q, from) => { const w = flat(q); if (w.length < 2) return [];
  return POI.map(o => { const names = [o.en, o.kn].map(flat), kinds = [KIND[o.poi], T(KIND[o.poi])].map(flat), hit = names.some(n => n.startsWith(w)) ? 0 : names.some(n => n.split(' ').some(x => x.startsWith(w))) ? 1 : names.some(n => n.includes(w)) ? 2 : kinds.some(k => k.startsWith(w) || w === k + 's' || w === k + 'es') ? 3 : 9; return [o, hit]; })
    .filter(x => x[1] < 9).sort((a, b) => a[1] - b[1] || (from ? CORE.km(from, a[0]) - CORE.km(from, b[0]) : a[0].en.localeCompare(b[0].en))).slice(0, 25).map(x => x[0]); };
const ptOf = v => v ? (typeof v === 'object' ? v : byId(v)) : null;
const FD = { k: 'to', el: null };
function openFinder(k) {
  closeFinder(); FD.k = k === 'from' || isStop(k) ? k : 'to'; const s = S.home, canGps = MODE === 'server' && !!navigator.geolocation;
  const box = (k2, ph) => h`<div class="f ${k2 === 'from' ? 'up' : isStop(k2) ? 'mid' : 'down'}"><input id="fd-${k2}" data-k="${k2}" type="search" value="${nameOf(k2)}" placeholder="${ph}" autocomplete="off" autocapitalize="words" enterkeyhint="search" aria-label="${k2 === 'from' ? T('From') : isStop(k2) ? T('Stop') : T('To')}" aria-controls="fd-list"></div>`;
  const d = document.createElement('div'); d.className = 'finder'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', T('Search a place'));
  d.innerHTML = h`<div class="fd-top"><button type="button" class="fd-back" data-fd="back" aria-label="${T('Back')}">${ic('back')}</button><b>${isStop(FD.k) ? T('Add a stop') : T('Where do you want to go?')}</b></div>
    <div class="fd-fields fromto">${box('from', T('Search a place'))}${[...new Set([...homeStops().map((x, i) => 'stop' + i), ...(isStop(FD.k) ? [FD.k] : [])])].map(k2 => box(k2, T('Add a stop on the way')))}${box('to', T('Where to?'))}</div>
    <div class="fd-acts">${canGps ? h`<button type="button" data-fd="gps">${ic('gps')}${T('Use my current location')}</button>` : ''}<button type="button" data-fd="map">${ic('mappin')}${T('Choose on map')}</button></div>
    <div class="fd-list" id="fd-list" role="listbox"></div>`.__h;
  document.body.append(d); document.body.classList.add('finding'); FD.el = d;
  d.addEventListener('click', e => { const b = e.target.closest('[data-fd],[data-id],[data-poi],[data-rec],[data-geo]'); if (!b) return; if (b.dataset.geo) return pickVal(FD.geo[+b.dataset.geo]); if (b.dataset.id) return pickPlace(b.dataset.id); if (b.dataset.poi) return pickVal(FD.pois[+b.dataset.poi]); if (b.dataset.rec) return pickVal(FD.rec[+b.dataset.rec]); const a = b.dataset.fd;
    if (a === 'back') return closeFinder(); const k2 = FD.k; closeFinder(); if (a === 'gps') DO.gps(k2); else if (a === 'map') DO.pickMap(k2); });
  d.addEventListener('focusin', e => { const i = e.target.closest('input[data-k]'); if (i) { FD.k = i.dataset.k; i.select(); list(); } });
  d.addEventListener('input', e => { if (e.target.closest('input[data-k]')) { e.target.dataset.typed = '1'; list(); } });
  d.addEventListener('keydown', e => { const items = [...d.querySelectorAll('.fd-item')], at = items.indexOf(document.activeElement);
    if (e.key === 'Escape') { e.preventDefault(); closeFinder(); }
    else if (e.key === 'ArrowDown' && items.length) { e.preventDefault(); items[Math.min(items.length - 1, at + 1)].focus(); }
    else if (e.key === 'ArrowUp' && items.length) { e.preventDefault(); if (at <= 0) d.querySelector('#fd-' + FD.k).focus(); else items[at - 1].focus(); }
    else if (e.key === 'Enter' && e.target.matches('input[data-k]')) { e.preventDefault(); if (items[0] && e.target.value.trim() && e.target.dataset.typed) items[0].click(); } });
  list(); setTimeout(() => d.querySelector('#fd-' + FD.k).focus(), 30);
}
function closeFinder() { if (FD.el) FD.el.remove(); FD.el = null; document.body.classList.remove('finding'); }
addEventListener('hashchange', closeFinder);
document.addEventListener('click', e => { const o = e.target.closest('[data-open]'); if (o) openFinder(o.dataset.open); });
/* One row per place: name, area and, when choosing the drop, the distance from the pickup with a "Too far" mark over the trip limit. */
function list() {
  const d = FD.el; if (!d) return; const k = FD.k, s = S.home, inp = d.querySelector('#fd-' + k), q = inp.dataset.typed ? inp.value : '', others = usedBy(k), other = { some: o => others.some(x => same(o, x)) }, from = ptOf(s.from);
  d.querySelectorAll('input[data-k]').forEach(i => i.closest('.f').classList.toggle('on', i.dataset.k === k));
  const away = p => k !== 'from' && from ? Math.round(CORE.km(from, p) * 1.3 * 10) / 10 : null;
  const row = (p, icon) => { const km = away(p), far = km != null && km > B.maxKm; return h`<button type="button" class="fd-item" role="option" data-id="${p.id}">${ic(icon)}<span class="grow"><b>${nm(p)}</b><small>${p.outside ? T('Outside the city') : T('Inside Shivamogga')}${km != null ? h` · ${T('about')} ${km} km` : ''}</small></span>${far ? h`<span class="tag red">${T('Too far')}</span>` : ''}</button>`; };
  const spot = (o, attr, icon) => { const km = away(o), far = km != null && km > B.maxKm; return h`<button type="button" class="fd-item" role="option" ${raw(attr)}>${ic(icon)}<span class="grow"><b>${nm(o)}</b><small>${T(KIND[o.poi] || 'Place')} · ${T('near {place}').replace('{place}', nm(nearest(o)[0]))}${km != null ? h` · ${T('about')} ${km} km` : ''}</small></span>${far ? h`<span class="tag red">${T('Too far')}</span>` : ''}</button>`; };
  let all = findPlaces(q).filter(p => !others.includes(p.id));
  if (!q && k !== 'from' && from) all = all.slice().sort((x, y) => CORE.km(from, x) - CORE.km(from, y));
  const rec = q ? [] : recent().filter(x => !other.some(x)); FD.rec = rec; const pois = findPois(q, k !== 'from' ? from : null).filter(o => !other.some(o)); FD.pois = pois;
  d.querySelector('#fd-list').innerHTML = (all.length || pois.length ? h`${rec.length ? h`<h3>${T('Recent')}</h3>${rec.map((x, i) => typeof x === 'string' ? row(byId(x), 'clock') : spot(x, 'data-rec="' + i + '"', 'clock'))}` : ''}${all.length ? h`<h3>${q ? T('Places') : T('All places')}</h3>${all.map(p => row(p, 'mappin'))}` : ''}${pois.length ? h`<h3>${T('Hotels, shops and more')}</h3>${pois.map((o, i) => spot(o, 'data-poi="' + i + '"', 'mappin'))}` : ''}` : h`<p class="fd-none">${T('No place found. Try another name.')}<br>${T('Or choose the spot on the map.')}</p>`).__h; moreGeo(q);
}
const pickPlace = id => pickVal(id);
function pickVal(v) {
  const s = S.home, k = FD.k; if (!v) return; if (!isStop(k) && same(v, s[k === 'from' ? 'to' : 'from'])) return toast(T('Pickup and drop are the same place.'), true); if (usedBy(k).some(x => same(v, x))) return toast(T('This place is already in your trip.'), true);
  if (typeof v === 'object') v = { lat: v.lat, lng: v.lng, en: v.en, kn: v.kn, poi: v.poi };
  setV(k, v); s[k + 'Kind'] = typeof v === 'object' ? 'poi' : null; if (k === 'from') s.z = null; s.picking = false; addRecent(v); setBox(k);
  const f = FD.el.querySelector('#fd-' + k); f.value = nameOf(k); delete f.dataset.typed;
  if (k === 'from' && !s.to) { FD.k = 'to'; FD.el.querySelector('#fd-to').focus(); list(); return; }
  closeFinder(); show(true);
}
DO.pickMap = k => { S.home.picking = k === 'to' || isStop(k) ? k : true; scrollTo(0, 0); show(true); };
DO.editPhone = () => { S.home.editPhone = true; show(true); setTimeout(() => { const i = document.getElementById('phone'); if (i) i.focus(); }, 50); };
DO.pickDone = () => { if (isStop(S.home.picking) && !getV(S.home.picking)) return toast(T('Move the map to set your stop'), true); if (S.home.picking === 'to' && !S.home.to) return toast(T('Move the map to set your drop'), true); S.home.picking = false; show(true); };
DO.swap = () => { const s = S.home; if (!s.to) return; [s.from, s.to] = [s.to, s.from]; homeStops().reverse(); [s.fromKind, s.toKind] = [s.toKind || (typeof s.from === 'object' ? 'pin' : null), s.fromKind]; show(true); };
DO.dropStop = i => { homeStops().splice(+i, 1); S.home.picking = false; show(true); };
DO.rideType = x => { S.home.pool = x === 'pool'; show(true); };
DO.setTo = x => { S.home.to = x; show(true); };
DO.dropAuto = () => { S.home.auto = null; show(true); };
/* Current location for the pickup or the drop. Browsers share it only on a secure (https) link, so a phone on the plain link is sent to the secure one. */
DO.gps = (k, quiet) => { k = k === 'to' || isStop(k) ? k : 'from'; const s = S.home; quiet = quiet === true;
  if (!navigator.geolocation) return toast(T('This phone cannot share its location. Move the map instead.'), true);
  if (!window.isSecureContext) { if (B.secure) { toast(T('Opening the secure link to use your location…')); setTimeout(() => { location.href = B.secure + '/' + location.hash; }, 900); return; } return toast(T('Location works only on a secure https link. Move the map instead.'), true); }
  if (!quiet) toast(T('Finding you…')); navigator.geolocation.getCurrentPosition(p => { const me = { lat: +p.coords.latitude.toFixed(5), lng: +p.coords.longitude.toFixed(5) }, [near, best] = nearest(me);
    if (best > 10) return quiet ? null : toast(T('You seem to be outside Shivamogga. Choose a pickup place from the list.'), true);
    let v = best < .3 ? near.id : me; if (usedBy(k).includes(v)) v = me; setV(k, v); s[k + 'Kind'] = 'gps'; s.z = 16; if (s.picking === k || (k === 'from' && s.picking === true)) s.picking = false;
    if (!quiet) toast(T('Nearest place') + ': ' + nm(near) + ', ' + best.toFixed(1) + ' km'); show(true); }, () => { if (!quiet) toast(T('Could not find your location. Choose a place from the list.'), true); }, { timeout: 10000, enableHighAccuracy: true }); };
DO.book = async v => { const s = S.home; keep('phone', v.phone); addRecent(s.to); addRecent(s.from); const pool = !!s.pool && !homeStops().length, t = await api('book', { from: s.from, to: s.to, stops: s.stops, pool, luggage: s.luggage, pay: PAYW[payWith()][3], payWith: payWith(), phone: v.phone, auto: s.auto }); addTicket(t.ticket); S.home = { from: 'bus-stand', to: '', pay: s.pay, payWith: s.payWith }; go('trip-' + t.ticket); };

const standPins = go => B.stands.map(s => ({ ...s, n: s.free, text: nm(s).replace(' (KSRTC)', ''), go: go && (() => go(s)) }));
VIEWS.stands = { title: 'Auto stands', load: async () => ({}), html: () => h`<div class="page"><h1>${T('Auto stands')}</h1><div class="two"><div class="stack"><div id="map"></div><p class="hint">${T('The number is how many autos are free now.')}</p></div><div class="list">${B.stands.map(s => h`<div class="item"><div class="grow"><b>${nm(s)}</b><br><span class="mute">${s.free} ${T('free now')} · ${s.total} ${T('verified autos')}${s.prepaid ? ' · ' + T('Prepaid counter') : ''}</span></div><button class="btn sm line" data-do="fromStand" data-arg="${s.place}">${T('Book here')}</button></div>`)}</div></div>${B.approx ? h`<p class="hint">${T('The place of Shivappa Nayaka Circle on the map is approximate.')}</p>` : ''}</div>`, after() { drawMap(document.getElementById('map'), standPins()); } };
DO.fromStand = x => { S.home.from = x; S.home.to = S.home.to === x ? '' : S.home.to; go('home'); };

const starLine = d => d.stars ? h`★ ${d.stars} (${d.ratings}) · ` : '';
const driverCard = (d, t) => h`<div class="card"><div class="row" style="align-items:flex-start">${face(d.photo, 'xl')}<div class="grow stack" style="gap:8px"><h2>${d.name}</h2>${tag(d.status)}${topTag(d)}<span>${starLine(d)}${d.trips} ${T('rides')}</span>${plate(d.reg)}</div></div>${t && d.phone ? h`<div class="row wrap"><a class="btn line sm grow" href="tel:${d.phone}">${ic('phone')}${T('Call driver')} ${d.phone}</a></div>` : ''}</div>`;
const rideDriver = d => h`<div class="drv-row">${face(d.photo)}<div class="grow dr-mid"><b>${d.name}${d.status === 'active' ? h`<span class="vchk" title="${T('Verified')}" aria-label="${T('Verified')}">${ic('ok')}</span>` : ''}</b><span class="small mute">${starLine(d)}${d.trips} ${T('rides')}</span>${topTag(d)}</div>${d.phone ? h`<a class="circ" href="tel:${d.phone}" aria-label="${T('Call driver')}">${ic('phone')}</a><a class="circ" href="sms:${d.phone}" aria-label="${T('Message driver')}">${ic('msg')}</a>` : ''}</div>`;
const STEPS = ['requested', 'accepted', 'started', 'completed'], stepBar = s => h`<ol class="steps">${[T('Booked'), T('Auto coming'), T('On the way'), T('Finished')].map((x, i) => h`<li class="${STEPS.indexOf(s) >= i ? 'on' : ''}">${x}</li>`)}</ol>`;
const payText = t => { const w = t.pay.with || (t.pay.how === 'prepaid' ? 'upi' : 'cash'), n = T(PAYW[w] ? PAYW[w][0] : 'Cash'); return t.counter && t.pay.how === 'prepaid' && t.pay.state !== 'refunded' ? n + ' · ' + T('Paid at the counter') : t.pay.how === 'prepaid' ? n + ' · ' + (t.pay.state === 'refunded' ? T('Refunded (demo)') : T('Already paid (demo)')) : t.pay.state === 'none' ? T('Nothing to pay') : n + ' · ' + (t.status === 'completed' ? T('Paid to the driver') : T('Pay the driver this amount')); };
const ticketCard = t => h`<div class="ticket" style="--tear:96px"><div class="a"><div><b>${T('E-ticket')}</b><br><span class="num">${t.ref}</span></div><span class="fare">${rs(t.fare.total)}</span></div><div class="b"><dl class="kv"><dt>${T('From')}</dt><dd><b>${nm(t.from)}</b></dd>${stopsIn(t).map((x, i) => h`<dt>${T('Stop')} ${i + 1}</dt><dd><b>${nm(x)}</b></dd>`)}<dt>${T('To')}</dt><dd><b>${nm(t.to)}</b></dd>${t.pool ? h`<dt>${T('Ride')}</dt><dd>${T('Share auto')}</dd>` : ''}${t.driver && t.driver.reg ? h`<dt>${T('Auto')}</dt><dd class="num">${t.driver.reg}</dd>` : ''}<dt>${T('Distance')}</dt><dd>${t.fare.km} km${t.estimated ? ' ' + T('(about)') : ''}</dd><dt>${T('Payment')}</dt><dd>${payText(t)}</dd></dl><details class="tk-fare"><summary>${T('How the fare is worked out')}</summary>${fareRows(t.fare)}</details></div></div>`;

/* ---------- share auto: waiting for a co-passenger, then who shares the auto ---------- */
let poolT = null;
const poolWait = t => { const p = t.pool; clearTimeout(poolT); if (p.open) poolT = setTimeout(() => { if (location.hash.endsWith(t.ticket)) show(false); }, Math.max(1000, p.until - (t.now || Date.now()) + 500));
  return h`<h1>${p.open ? T('Finding a co-passenger') : T('No co-passenger yet')}</h1>${p.open ? RADAR : ''}<p class="${p.open ? 'radar-note' : ''}">${p.open ? T('Someone going your way. We look till {time}.').replace('{time}', clock(p.until)) : T('Nobody is going your way right now. You choose what to do.')}</p>
  ${p.open ? '' : h`<button class="btn go wide" data-do="poolWait" data-arg="${t.ticket}">${T('Keep looking')}</button>`}
  ${B.demo ? h`<button class="btn wide" data-do="demoMate" data-arg="${t.ticket}">${ic('users')}${T('Add a sample co-passenger (demo)')}</button>` : ''}
  <button class="btn line wide" data-do="poolSolo" data-arg="${t.ticket}" data-sure="${T('Take an own auto for {n}?').replace('{n}', rs(p.solo))}">${T('Take an own auto')} · ${rs(p.solo)}</button>`; };
const poolCard = t => { const p = t.pool; if (!p || p.state === 'wait' || t.status === 'cancelled') return ''; if (p.state === 'left') return h`<div class="pool-card">${ic('users')}<span class="grow"><b>${T('Your co-passenger cancelled')}</b><span class="small mute">${T('Your fare stays the same.')}</span></span></div>`;
  const st = { accepted: T('Waiting to be picked up'), started: T('In the auto'), completed: T('Reached') }[p.mateStatus];
  return h`<div class="pool-card">${ic('users')}<span class="grow"><b>${T('Sharing with {name}').replace('{name}', p.mate)}</b><span class="small mute">${st ? st + ' · ' : ''}${p.same ? T('Same drop place') : p.drop === 1 ? T('You are dropped first') : T('You are dropped second')}</span></span><span class="tag green">${T('You save {n}').replace('{n}', rs(t.fare.shareOff || 0))}</span></div>`; };
DO.poolWait = async x => { await api('poolWait', { ticket: x }); show(true); };
DO.poolSolo = async x => { await api('poolSolo', { ticket: x }); show(true); };
DO.demoMate = async x => { await api('demoMate', { ticket: x }); toast(T('Co-passenger found')); show(true); };

/* No auto within the normal distance: ask the passenger before calling one from farther away. */
const farAskView = t => { const f = t.farAsk; return h`<h1>${T('No auto nearby')}</h1><p class="warn">${T('No auto within {near} km. One is {km} km away, about {mins} minutes. Ask the driver to come?').replace('{near}', f.near).replace('{km}', f.km).replace('{mins}', f.mins)}</p>
  ${f.fee ? h`<dl class="kv num"><dt>${T('Fixed fare')}</dt><dd>${rs(f.total - f.fee)}</dd><dt>${T('Far pickup fee')}</dt><dd>${rs(f.fee)}</dd><dt><b>${T('Total')}</b></dt><dd><b>${rs(f.total)}</b></dd></dl>` : ''}
  <button class="btn go wide" data-do="farYes" data-arg="${t.ticket}">${T('Yes, ask')}</button><button class="btn line wide" data-do="farNo" data-arg="${t.ticket}">${T('No, show nearest stand')}</button>`; };
const nearStand = t => { if (!t.from || !isFinite(t.from.lat) || !B.stands.length) return ''; const [s, k] = B.stands.map(x => [x, CORE.km(t.from, x)]).sort((a, b) => a[1] - b[1])[0]; return h`<div class="band"><b>${T('Nearest auto stand')}</b><span>${nm(s)} · ${k.toFixed(1)} km · ${s.free} ${T('free now')}</span></div>`; };
DO.farYes = x => api('farAnswer', { ticket: x, yes: true }); DO.farNo = x => api('farAnswer', { ticket: x, yes: false });
/* Searching animation: rings spread out from the pickup, a beam sweeps round, nearby autos light up. */
const RADAR = raw('<div class="radar" aria-hidden="true"><span class="ring"></span><span class="ring"></span><span class="ring"></span><span class="sweep"></span>'
  + [[18, 30, 0], [72, 22, .8], [80, 66, 1.6], [26, 74, 2.4], [50, 12, 3.2]].map(([x, y, d]) => '<span class="blip" style="left:' + x + '%;top:' + y + '%;animation-delay:' + d + 's">' + CAR.__h + '</span>').join('')
  + '<span class="me"><svg viewBox="0 0 24 24"><path d="M12 22s7-6.4 7-12a7 7 0 10-14 0c0 5.6 7 12 7 12z" fill="#1b9a5c" stroke="#fff" stroke-width="2"/><circle cx="12" cy="10" r="2.6" fill="#fff"/></svg></span></div>');
VIEWS.trip = {
  title: 'Your ride', live: true, narrow: true, load: async a => { const t = await api('trip', { ticket: a }); t.fv = t.status === 'completed' && B.me && B.me.role === 'passenger' ? await api('favs').catch(() => null) : null; return t; }, after: t => { rideMap = tripMap(t); flow(t); },
  html(t) {
    const d = t.driver, s = t.status, note = S.payAsk === t.ticket;
    const top = s === 'pooling' ? poolWait(t) : s === 'requested' ? h`<h1>${T('Finding your auto')}</h1>${RADAR}<p class="radar-note">${T('Searching for verified autos near you')}</p><p>${t.hail ? T('Waiting for this driver to accept.') : t.far ? T('Asking an auto from farther away.') : t.tried ? T('Asking the next driver.') : T('Asking the nearest verified driver.')}</p>`
      : s === 'far_ask' ? farAskView(t)
      : s === 'no_driver' ? h`<h1>${T('No auto is free now')}</h1><p>${T('Try again in a few minutes, or go to the nearest auto stand.')}</p>${nearStand(t)}<button class="btn go wide" data-do="retry" data-arg="${t.ticket}">${T('Try again')}</button><a class="btn line" href="#stands">${T('See auto stands')}</a>`
      : s === 'accepted' ? t.arrivedAt ? h`<h1>${T('Your auto has arrived')}</h1>${t.wait ? h`<p class="warn">${T('Free waiting till {time}, then {rate} a minute, up to {cap}.').replace('{time}', clock(t.arrivedAt + t.wait.free * 60000)).replace('{rate}', rs(t.wait.perMin)).replace('{cap}', rs(t.wait.cap))}</p>` : ''}` : h`<h1>${T('Your auto is coming')}</h1>` : s === 'started' ? h`<h1>${T('You are on the way')}</h1>` : s === 'completed' ? h`<h1>${T('Your journey is completed')}</h1>` : h`<h1>${T('This ride was cancelled')}</h1>`;
    const now2 = ['accepted', 'started'].includes(s);
    if (now2) return h`<div class="page narrow ride-now">${top}
      <div id="map" class="trip-map" aria-label="${T('Route on the map')}"></div>${liveLine}
      ${rideDriver(d)}
      ${poolCard(t)}
      ${s === 'accepted' ? h`<div class="band qr-otp"><a class="btn go grow" href="#scan">${ic('scan')}${T('Scan auto QR')}</a><span class="or">${T('or')}</span><span class="otp-show"><span class="small mute">${T('OTP')}</span><b class="code">${t.code}</b></span></div>` : ''}
      ${S.demoRun === t.ticket ? h`<div class="demo-live" id="demo-live"><b>${T('Demo ride')}</b><span id="demo-msg">${s === 'accepted' ? T('A driver accepted and has arrived.') : T('The ride has started.')}</span><i id="demo-bar"></i></div>` : ''}
      ${ticketCard(t)}
      ${nightCard(t)}
      ${t.myPhone ? phoneRow(t) : ''}
      ${t.complaints.map(c => h`<a class="item card" style="display:flex" href="#complaints"><span class="grow"><b>${c.ref}</b><br>${T(B.cats[c.cat].en)}</span>${tag(c.status)}</a>`)}
      <div class="row wrap"><button class="btn line sm grow" data-do="shareRide" data-arg="${t.ticket}">${ic('share')}${T('Share my ride')}</button><a class="btn bad line sm grow" href="#report-${t.ticket}">${ic('alert')}${T('Report a problem')}</a></div>
      <div class="row wrap"><a class="btn line sm grow" href="#safety-${t.ticket}">${ic('shield')}${T('Helpline and SOS')}</a>${s === 'started' ? callLink(B.helpline, null, 'bad line sm') : ''}</div>${s === 'accepted' ? h`<button class="btn bad wide" data-do="cancelRide" data-arg="${t.ticket}" data-sure="${T('Cancel this ride?')}">${ic('no')}${T('Cancel ride')}</button>` : ''}</div>`;
    return h`<div class="page narrow">${['cancelled', 'no_driver', 'far_ask', 'pooling'].includes(s) ? '' : stepBar(s)}${top}${poolCard(t)}
      ${s === 'accepted' ? h`${driverCard(d, 1)}<div class="band"><h2>${T('Before you sit in the auto')}</h2><p>${T('Scan the QR code on the auto. It checks the driver and starts your ride.')}</p><a class="btn go wide" href="#scan">${ic('scan')}${T('Scan auto QR')}</a><p class="row wrap"><span>${T('Cannot scan? Tell this code to the driver:')}</span><b class="code">${t.code}</b></p></div>` : ''}
      ${['accepted', 'started'].includes(s) ? h`<a class="btn safety-btn wide" href="#safety-${t.ticket}">${ic('shield')}${T('Women’s safety: helpline and SOS')}</a>` : ''}
      ${['requested', 'accepted', 'started', 'far_ask', 'no_driver', 'pooling'].includes(s) && t.myPhone ? phoneRow(t) : ''}
      ${S.demoRun === t.ticket ? h`<div class="demo-live" id="demo-live"><b>${T('Demo ride')}</b><span id="demo-msg">${s === 'accepted' ? T('A driver accepted and has arrived.') : s === 'started' ? T('The ride has started.') : ''}</span><i id="demo-bar"></i></div>` : ''}
      ${s === 'started' ? h`${driverCard(d, 1)}<div class="row wrap"><button class="btn line grow" data-do="shareRide" data-arg="${t.ticket}">${ic('share')}${T('Share my ride')}</button>${callLink(B.helpline)}</div>` : ''}
      ${s === 'completed' && t.asked == null ? h`<div class="band"><h2>${T('Did you pay only')} ${rs(t.fare.total)}?</h2>${note ? h`<form class="stack" data-do="paidMore" data-arg="${t.ticket}"><label class="f">${T('How much did the driver ask for?')}<input id="asked" name="asked" type="number" inputmode="numeric" min="0" max="99999" required></label><p class="err"></p><button class="btn bad">${T('Report extra charge')}</button></form>` : h`<div class="row wrap"><button class="btn grow" data-do="paidOk" data-arg="${t.ticket}">${T('Yes')}</button><button class="btn bad line grow" data-do="askMore" data-arg="${t.ticket}">${T('No, asked for more')}</button></div>`}</div>` : ''}
      ${s === 'completed' && !(t.pool && t.pool.pickup) ? meterCard(t) : ''}
      ${s === 'completed' ? t.rating ? h`<p class="warn good">${T('Thank you for rating')} ${'★'.repeat(t.rating)}</p>${!t.comment && !(S.reviewed || {})[t.ticket] ? reviewForm(t) : ''}` : h`<div class="band"><h2>${T('How was the ride?')}</h2><div class="stars">${[1, 2, 3, 4, 5].map(n => h`<button data-do="rate" data-arg="${t.ticket} ${n}" aria-label="${n} ${T('stars')}">${STAR}</button>`)}</div></div>` : ''}
      ${s !== 'cancelled' ? h`<div id="map" class="trip-map" aria-label="${T('Route on the map')}"></div>` : ''}
      ${ticketCard(t)}
      ${s === 'completed' ? h`<details class="card" open><summary><b>${T('Receipt')}</b></summary>${fareRows(t.fare)}<dl class="kv num"><dt>${T('Driver')}</dt><dd>${d.name}, ${d.reg}</dd><dt>${T('Started')}</dt><dd>${when(t.startedAt)}</dd><dt>${T('Ended')}</dt><dd>${when(t.endedAt)}</dd></dl></details>` : ''}
      ${t.complaints.map(c => h`<a class="item card" style="display:flex" href="#complaints"><span class="grow"><b>${c.ref}</b><br>${T(B.cats[c.cat].en)}</span>${tag(c.status)}</a>`)}
      <div class="row wrap">${s === 'accepted' ? h`<button class="btn line sm grow" data-do="shareRide" data-arg="${t.ticket}">${ic('share')}${T('Share my ride')}</button>` : ''}${d ? h`<a class="btn bad line sm grow" href="#report-${t.ticket}">${ic('alert')}${T('Report a problem')}</a>` : ''}${s === 'completed' ? favButtons(t) : ''}${['requested', 'accepted', 'no_driver', 'pooling'].includes(s) ? h`<button class="btn bad sm grow" data-do="cancelRide" data-arg="${t.ticket}" data-sure="${T('Cancel this ride?')}">${ic('no')}${T('Cancel ride')}</button>` : ''}${['completed', 'cancelled'].includes(s) ? h`<a class="btn sm grow" href="#home">${T('Book another ride')}</a>` : ''}</div></div>`;
  },
};
/* Opened from the WhatsApp message: the same ride page, no sign in needed. The phone remembers the ticket. */
VIEWS.tk = { ...VIEWS.trip, title: 'Your e-ticket', load: async a => { if (passengerOnly()) addTicket(a); return VIEWS.trip.load(a); } };
DO.retry = a => api('retry', { ticket: a }); DO.cancelRide = a => api('cancel', { ticket: a });
DO.rate = async a => { const [t, n] = a.split(' '); await api('rate', { ticket: t, stars: +n }); };
DO.paidOk = async a => { const t = await api('trip', { ticket: a }); await api('paid', { ticket: a, amount: t.fare.total }); };
DO.askMore = a => { S.payAsk = a; show(true); };
DO.paidMore = async (v, a) => { const t = await api('trip', { ticket: a }), n = Math.round(+v.asked); if (!(n > t.fare.total)) throw new Error(T('This is not more than your ticket fare.')); const c = await api('complain', { ticket: a, cat: 'overcharge', asked: n, text: 'The driver asked for ₹' + n + '. The ticket fare was ₹' + t.fare.total + '.' }); await api('paid', { ticket: a, amount: n }); S.payAsk = null; addKey(c.key); toast(T('Reported to the Traffic Police') + ': ' + c.ref); };
DO.fav = async a => { await api('favourite', { ticket: a }); toast(T('Saved. We will ask this driver first next time.')); };
DO.shareRide = async a => { const t = await api('trip', { ticket: a }); await share('Public Eye', `I am going by auto ${t.driver.reg} with ${t.driver.name}, from ${t.from.en}${stopsIn(t).length ? ' via ' + stopsIn(t).map(x => x.en).join(', ') : ''} to ${t.to.en}. Ride ${t.ref}.`, MODE === 'server' ? baseUrl() + '#share-' + t.share : ''); };

VIEWS.scan = {
  title: 'Scan', narrow: true, load: async () => { const l = passengerOnly() ? await api('trips', { tickets: tickets() }) : [], t = l.find(x => x.status === 'accepted'); return { t, demo: t && B.demo ? await api('demoStickers', { ticket: t.ticket }) : null }; },
  html: ({ t, demo }) => h`<div class="page narrow"><h1>${T('Scan the QR on the auto')}</h1>${t ? h`<p>${T('Your auto is')} ${plate(t.driver.reg, 1)}</p>` : ''}
    ${canCam() ? h`<div class="video"><video id="cam" playsinline muted></video><div class="aim"></div><button class="btn go" data-do="cam" id="cam-btn">${ic('cam')}${T('Open camera')}</button></div>` : h`<p class="warn">${T('Open your phone camera app and point it at the QR code. It will open this app.')}</p>`}
    <label class="btn line wide" style="position:relative">${ic('cam')}${T('Take a photo of the QR')}<input type="file" accept="image/*" capture="environment" id="qr-file" style="position:absolute;inset:0;opacity:0;width:100%;height:100%"></label>
    <form class="card" data-do="typed"><label class="f">${T('Or type the auto number')}<input id="typed-reg" name="reg" autocomplete="off" autocapitalize="characters" placeholder="KA 14 A 1234" required></label><p class="err"></p><button class="btn">${T('Check this auto')}</button></form>
    ${demo ? h`<div class="band"><b>${T('For the demo: choose which sticker is scanned')}</b><div class="row wrap">${demo.map(d => h`<a class="btn sm line grow" href="#v-${d.token}">${d.right ? T('My auto') : T('A different auto')}</a>`)}</div></div>` : ''}</div>`,
};
DO.cam = async () => { const b = document.getElementById('cam-btn'); try { await startCam(document.getElementById('cam'), t => go('v-' + t)); b.remove(); } catch { b.remove(); toast(T('The camera is not available here. Take a photo or type the number.'), true); } };
DO.typed = async v => { const d = await api('verify', { reg: v.reg }); if (d.token) go('v-' + d.token); else go('n-' + v.reg.replace(/[^a-z0-9]/gi, '')); };
document.addEventListener('change', async e => { if (e.target.id !== 'qr-file' || !e.target.files[0]) return; try { const { canvas } = await shrink(e.target.files[0], 1400), t = qrToken(readCanvas(canvas)); if (!t) return toast(T('No auto QR found in this photo. Go closer and try again.'), true); go('v-' + t); } catch (x) { toast(x.message, true); } });

const BIG = { active: ['', 'ok', 'Verified auto', 'The driver and papers are approved.'], expired: ['yellow', 'alert', 'Papers have expired', 'This auto cannot take rides until the papers are renewed.'], suspended: ['red', 'no', 'Suspended by Traffic Police', 'Do not board this auto.'], unknown: ['red', 'no', 'Not a registered auto', 'This auto is not in the police list. Do not board.'] };
const verifyView = load => ({
  title: 'Check auto', narrow: true, async load(a) { const l = passengerOnly() ? await api('trips', { tickets: tickets() }) : [], t = l.find(x => x.status === 'accepted'); return { d: await api('verify', { ...load(a), ticket: t && t.ticket }), t, a }; },
  html({ d, t, a }) {
    const [c, i, x, y] = BIG[d.status], wrong = d.match === false, good = d.match === true && d.status === 'active', byNumber = load(a).reg;
    return h`<div class="page narrow">${wrong && d.status === 'active' ? h`<div class="big-status red">${ic('no')}<h1>${T('This is not your auto')}</h1><p>${T('Look for this number')}: ${plate(t.driver.reg, 1)}</p></div>` : h`<div class="big-status ${c}">${ic(i)}<h1>${T(x)}</h1><p>${T(y)}</p></div>`}
    ${d.status === 'unknown' ? d.reg ? plate(d.reg) : '' : h`<div class="card verify-card"><div class="row" style="align-items:flex-start">${face(d.photo, 'xl')}<div class="grow stack" style="gap:8px"><h2>${d.name}</h2>${topTag(d)}${plate(d.reg)}<span>${starLine(d)}${d.trips} ${T('rides')}</span></div></div><dl class="kv"><dt>${T('Permit valid till')}</dt><dd>${day(d.permitTill)}</dd><dt>${T('Permit area')}</dt><dd>${d.zone === 'district' ? T('City and district') : T('Inside the city')}</dd><dt>${T('Auto stand')}</dt><dd>${nm(d.stand)}</dd>${d.vehicleType ? h`<dt>${T('Auto')}</dt><dd>${d.vehicleType}${d.fuel ? ', ' + T(d.fuel) : ''}${d.year ? ', ' + d.year : ''}</dd>` : ''}${d.id ? h`<dt>${T('Driver ID')}</dt><dd class="num">${d.id}</dd>` : ''}${d.since ? h`<dt>${T('Verified since')}</dt><dd>${day(new Date(d.since).toISOString())}</dd>` : ''}</dl>${d.papers && d.papers.length ? h`<h3>${T('Documents')}</h3><div class="list">${d.papers.map(PAPER)}</div>` : ''}${d.bad.map(b => h`<p class="warn red">${T(b.name)}: ${T('expired on')} ${day(b.till)}</p>`)}</div>`}
    ${good ? h`<div class="band"><h2>${T('Does this match?')}</h2><p>${T('Check the driver face and the number on the auto.')}</p><button class="btn go wide" data-do="startRide" data-arg="${t.ticket} ${byNumber ? 'reg:' + byNumber : 'token:' + d.token}">${T('Yes, start the ride')}</button><a class="btn bad line" href="#report-${t.ticket}">${T('No, it does not match')}</a></div>` : ''}
    ${d.officer && d.id ? h`<div class="row wrap"><a class="btn grow" href="#police-driver-${d.id.toLowerCase()}">${T('Open full record')}</a><a class="btn line grow" href="#police-inspect-${d.id.toLowerCase()}">${T('Start inspection')}</a></div>` : ''}
    ${!t && !d.officer && d.status === 'active' && passengerOnly() ? d.free ? h`<button class="btn go wide" data-do="hail" data-arg="${d.token}">${T('Ride with this auto at the fixed fare')}</button>` : h`<p class="warn">${T('This driver is offline or busy, so the fixed-fare ticket cannot be made now.')}</p>` : ''}
    ${!good && passengerOnly() ? h`<a class="btn bad line" href="#report${d.reg ? '-n' + d.reg.replace(/ /g, '') : ''}">${ic('alert')}${T('Report this auto')}</a>` : ''}
    <a class="btn line" href="#scan">${T('Check another auto')}</a></div>`;
  },
});
VIEWS.v = verifyView(a => ({ token: a })); VIEWS.n = verifyView(a => ({ reg: a.toUpperCase() }));
DO.startRide = async a => { const [t, x] = a.split(' '), [k, v] = x.split(':'); await api('start', { ticket: t, [k]: v }); toast(T('Ride started. Have a safe journey.')); go('trip-' + t); };
DO.hail = t => { S.home.auto = t; go('home'); };

VIEWS.rides = { title: 'My rides', live: true, load: () => api('trips', { tickets: tickets() }), html: l => h`<div class="page narrow"><h1>${T('My rides')}</h1>${l.length ? h`<div class="list">${l.map(t => h`<a class="item" href="#trip-${t.ticket}"><div class="grow"><b>${nm(t.from)} → ${nm(t.to)}</b><br><span class="mute small">${when(t.at)}${stopsText(t)}${t.pool ? ' · ' + T('Share auto') : ''}${t.driver ? ' · ' + t.driver.name : ''}</span></div><div class="right"><b class="num">${rs(t.fare.total)}</b><br>${tag(t.status)}</div></a>`)}</div>` : h`<div class="empty">${T('No rides yet.')}<a class="btn" href="#home">${T('Book a ride')}</a></div>`}${!B.me ? h`<p class="hint">${T('Rides are kept on this phone. Make an account to see them on any phone.')} <a href="#join">${T('Make an account')}</a></p>` : ''}</div>` };

const CATI = { women: 'shield', overcharge: 'money', refusal: 'refuse', harassment: 'person', dangerous: 'speed', mismatch: 'scan', lost: 'bag', other: 'more' };
VIEWS.report = {
  title: 'Report a problem', narrow: true, async load(a) { const r = { reg: '', t: null }; if (a && a[0] === 'n') r.reg = a.slice(1).toUpperCase(); else if (a) r.t = await api('trip', { ticket: a }); else { const l = await api('trips', { tickets: tickets() }); r.last = l.filter(t => t.driver).slice(0, 3); } return r; },
  html: ({ t, reg, last }) => h`<div class="page narrow"><h1>${T('What went wrong?')}</h1><div class="warn red danger-bar"><b>${T('In danger now? Call the police first.')}</b>${callLink(B.helpline)}</div>${t ? '' : h`<a class="quick" href="#refused">${ic('refuse')}<span class="grow"><b>${T('Auto refused my ride')}</b><span class="small mute">${T('Just scan or type the auto number')}</span></span>${ic('fwd')}</a>`}
    ${t ? h`<p>${T('About your ride')} <b>${t.ref}</b>, ${t.driver ? t.driver.name + ', ' + t.driver.reg : ''}</p>` : last && last.length ? h`<div class="stack" style="gap:6px"><b>${T('Is it about one of these rides?')}</b><div class="chips">${last.map(x => h`<a class="chip" href="#report-${x.ticket}">${when(x.at)} · ${nm(x.to)}</a>`)}</div></div>` : ''}
    <form class="stack" data-do="complain" data-arg="${t ? t.ticket : ''}"><fieldset><legend>${T('Choose one')}</legend><div class="tiles">${Object.entries(B.cats).map(([k, c]) => h`<label class="tile">${ic(CATI[k])}<input type="radio" name="cat" value="${k}" required>${T(c.en)}</label>`)}</div></fieldset>
    <div class="women-note">${ic('shield')}<span><b>${T('Urgent: sent to every Traffic Police officer.')}</b><br>${T('In danger now? Call')} <a href="tel:112">112</a> · <a href="tel:181">181</a> · <a href="tel:1091">1091</a> · <a href="#safety">${T('Send an SOS')}</a></span></div>
    <label class="f">${T('Tell us what happened')}<textarea id="what" name="text" maxlength="1000" required></textarea></label>
    ${!t ? h`<label class="f">${T('Auto number, if you know it')}<input id="creg" name="reg" value="${reg}" autocapitalize="characters" autocomplete="off" placeholder="KA 14 A 1234"></label><label class="f">${T('Where did it happen?')}<select id="cplace" name="place"><option value="">${T('Choose a place')}</option>${options(B.places.map(p => [p.id, nm(p)]))}</select></label><label class="f">${T('Your mobile number')}<input id="cphone" name="phone" type="tel" inputmode="numeric" value="${minePhone()}" required></label>` : ''}
    ${photoField('complaint', T('Photo, if you have one'))}<p class="err"></p><button class="btn go wide">${T('Send to Traffic Police')}</button><p class="hint">${T('The driver will not see your number.')}</p></form><a class="btn line" href="#complaints">${T('See my complaints')}</a></div>`,
};
DO.complain = async (v, a) => { const c = await api('complain', { ...v, ticket: a || undefined, photo: photos.complaint }); if (v.phone) keep('phone', v.phone); addKey(c.key); photos = {}; toast(T('Sent. Your complaint number is') + ' ' + c.ref); go('complaints'); };
const complaintCard = c => h`<article class="card"><div class="row wrap"><h2 class="grow num">${c.ref}</h2>${tag(c.status)}</div><p><b>${T(B.cats[c.cat].en)}</b>${c.reg ? ' · ' + c.reg : ''}</p><p>${c.text}</p><ol class="history">${c.history.map(x => h`<li><span class="mute small">${when(x.at)}</span><br>${x.text}</li>`)}</ol></article>`;
VIEWS.complaints = { title: 'My complaints', live: true, narrow: true, load: () => api('myComplaints', { keys: ckeys() }), html: l => h`<div class="page narrow"><h1>${T('My complaints')}</h1>${S.tracked ? complaintCard(S.tracked) : ''}${l.length ? l.map(complaintCard) : h`<p class="mute">${T('You have not sent any complaint from this phone.')}</p>`}<a class="btn bad" href="#report">${ic('alert')}${T('Report a problem')}</a><details class="card"><summary><b>${T('Find a complaint by its number')}</b></summary><form class="stack" data-do="track"><label class="f">${T('Complaint number')}<input id="tref" name="ref" placeholder="GRV-2026-0001" autocapitalize="characters" required></label><label class="f">${T('Last 4 digits of your mobile')}<input id="tlast" name="last4" inputmode="numeric" maxlength="4" required></label><p class="err"></p><button class="btn">${T('Find')}</button></form></details></div>` };
DO.track = async v => { S.tracked = await api('track', v); show(true); };

/* ---------- accounts ---------- */
const DEMO_ROLES = [['passenger', 'Passenger', 'user'], ['driver', 'Driver', 'stand'], ['officer', 'Police', 'shield'], ['admin', 'Admin', 'gear']];
/* Sign in: one card, mobile number and password, with the other ways in below it. */
const phoneBox = (id, auto, v) => h`<span class="phone-in"><span aria-hidden="true">+91</span><input id="${id}" name="phone" type="tel" inputmode="numeric" maxlength="10" pattern="[0-9 ]{10,12}" autocomplete="${auto}" placeholder="${T('10 digits')}" value="${v || ''}" required></span>`;
const passBox = (id, auto, min, field = 'password') => h`<span class="pw-in"><input id="${id}" name="${field}" type="password" autocomplete="${auto}" ${min ? raw('minlength="6"') : ''} required><button type="button" class="pw-eye" data-do="pw" data-arg="${id}" aria-label="${T('Show password')}" aria-pressed="false">${ic('eye')}</button></span>`;
/* Sign in: pick Passenger, Auto driver or Traffic Police; each tab says what that role can do. */
const ROLES = [['passenger', 'Passenger', 'user', ['Book a prepaid auto at a fixed fare', 'Scan the auto QR to check the driver', 'Rate, save favourites or report a problem']],
  ['driver', 'Auto driver', 'stand', ['Get ride requests near your stand', 'Navigate, collect the fare, rate the passenger', 'Your QR code, rides, earnings and papers']],
  ['officer', 'Traffic Police', 'shield', ['Live dashboard of autos, rides and complaints', 'Scan an auto to check permits and papers', 'Act on complaints, approve drivers, reports']]];
/* A formal portal frame for sign in and sign up: plain header, one card, how data is kept, and the demo notice. */
const authShell = inner => h`<div class="gov"><div class="gov-band"><span class="gov-mark">${LOGO}</span><div><b>Public Eye</b></div><button type="button" class="gov-lang" data-do="lang" lang="en" aria-label="${lang === 'kn' ? 'Lang: switch to English' : 'Lang: switch to Kannada'}">Lang</button></div>
  <div class="gov-card">${inner}</div><p class="gov-foot"><span>${T('Hackathon prototype with sample data. Not an official government service.')}<br><a href="#terms">${T('Terms of use')}</a> · <a href="#privacy">${T('Privacy notice')}</a></span></p></div>`;
/* Mobile number check: send a 6-digit code, then type it. In the demo the code is shown, because no SMS service is connected. */
const otpBox = purpose => h`<div class="otp-row"><button type="button" class="btn line sm otp-send" data-do="sendOtp" data-arg="${purpose}">${ic('phone')}${T('Send code')}</button><span class="otp-msg small" aria-live="polite"></span></div><label class="f">${T('Code sent by SMS')}<input name="otp" class="otp-in" inputmode="numeric" maxlength="6" pattern="[0-9]{6}" autocomplete="one-time-code" placeholder="${T('6 digits')}" required></label>`;
DO.sendOtp = async purpose => { const btn = document.querySelector('[data-do=sendOtp][data-arg=' + purpose + ']'), form = btn && btn.closest('form'), ph = form && form.querySelector('input[name=phone]'); if (!ph || !ph.value.trim()) throw new Error(T('Enter your mobile number first.'));
  const res = await api('otpSend', { phone: ph.value, purpose }), msg = form.querySelector('.otp-msg'); if (msg) msg.innerHTML = h`${T('Code sent to ••••{n}.').replace('{n}', res.last4)}${res.demoCode ? h` <b class="demo-code">${T('Demo code')}: ${res.demoCode}</b>` : ''}`.__h;
  const inp = form.querySelector('input[name=otp]'); if (inp) inp.focus(); let n = 30; btn.disabled = true; btn.textContent = T('Send again in {n}s').replace('{n}', n);
  const tick = setInterval(() => { n--; if (!btn.isConnected) return clearInterval(tick); btn.textContent = n > 0 ? T('Send again in {n}s').replace('{n}', n) : T('Send again'); if (n <= 0) { clearInterval(tick); btn.disabled = false; } }, 1000); };
const JOIN = { passenger: '#join', driver: '#driver-join', officer: '#officer-join' };
VIEWS.login = { title: 'Log in', narrow: true, load: async () => ({}), html: () => { const k = S.loginRole || 'passenger', otp = S.loginWay === 'otp', [, name] = ROLES.find(x => x[0] === k);
  return authShell(h`<h1>${T('Sign in')}</h1>
    <form class="stack" data-do="${otp ? 'loginOtp' : 'login'}">
      <div class="f"><span class="lab">${T('I am a')}</span><div class="role-tabs" role="tablist" aria-label="${T('I am a')}">${ROLES.map(([r2, n2, i2]) => h`<button type="button" role="tab" aria-selected="${String(r2 === k)}" data-do="loginRole" data-arg="${r2}">${ic(i2)}<span>${T(n2)}</span></button>`)}</div></div>
      <label class="f">${T('Mobile number')}${phoneBox('lphone', 'username')}</label>
      ${otp ? otpBox('login') : h`<label class="f">${T('Password')}${passBox('lpass', 'current-password')}</label>`}
      <div class="gov-links"><button type="button" class="linkbtn" data-do="loginWay" data-arg="${otp ? 'pass' : 'otp'}">${otp ? T('Use password instead') : T('Sign in with OTP')}</button>${otp ? '' : h`<a href="#forgot">${T('Forgot password?')}</a>`}</div>
      <p class="err"></p><button class="btn go wide">${T('Sign in')}</button></form>
    <p class="gov-new">${T('New user?')} <a href="${JOIN[k]}"><b>${T('Register as')} ${T(name)}</b></a></p>${k === 'passenger' ? h`<p class="gov-new">${T('No account?')} <a href="#call"><b>${T('Book by phone call')}</b></a></p>` : ''}
    ${B.demo ? h`<section class="demo-acc" aria-label="${T('Demo accounts')}"><h2>${T('Demo accounts')}</h2>
      ${ROLES.map(([r2, n2, i2]) => h`<div class="demo-row"><span class="demo-ic">${ic(i2)}</span><span class="demo-who"><b>${T(n2)}</b><span class="small mute num">${DEMO_WHO[r2]}</span></span><button type="button" class="btn sm" data-do="as" data-arg="${r2}">${T('Sign in')}</button><button type="button" class="btn line sm" data-do="tour" data-arg="${r2}" aria-label="${T('Watch the demo')}: ${T(n2)}">${T('Demo')}</button></div>`)}<div class="demo-row"><span class="demo-ic">${ic('phone')}</span><span class="demo-who"><b>${T('Book by phone call')}</b><span class="small mute">${T('Call the police, get an e-ticket')}</span></span><button type="button" class="btn line sm" data-do="tour" data-arg="call" aria-label="${T('Watch the demo')}: ${T('Book by phone call')}">${T('Demo')}</button></div><div class="demo-row"><span class="demo-ic">${ic('users')}</span><span class="demo-who"><b>${T('Stops and Share auto')}</b><span class="small mute">${T('Two passengers, one auto, a lower fare')}</span></span><button type="button" class="btn line sm" data-do="tour" data-arg="share" aria-label="${T('Watch the demo')}: ${T('Stops and Share auto')}">${T('Demo')}</button></div><div class="demo-row"><span class="demo-ic">${ic('clock')}</span><span class="demo-who"><b>${T('Schedule an auto')}</b><span class="small mute">${T('By the hour, day, week or month')}</span></span><button type="button" class="btn line sm" data-do="tour" data-arg="hire" aria-label="${T('Watch the demo')}: ${T('Schedule an auto')}">${T('Demo')}</button></div></section>` : ''}<p class="gov-new"><a href="#get-app"><b>${T('Get the app')}</b></a></p>`); } };
DO.loginWay = w => { S.loginWay = w; show(true); return false; };
DO.loginOtp = async v => { const res = await api('otpLogin', { phone: v.phone, otp: v.otp }); setToken(res.token); S.tracked = null; go(start(res.me.role)); };
VIEWS.forgot = { title: 'Reset password', narrow: true, load: async () => ({}), html: () => authShell(h`<h1>${T('Reset your password')}</h1>
  <form class="stack" data-do="resetPw"><label class="f">${T('Mobile number')}${phoneBox('fphone', 'username')}</label>${otpBox('reset')}<label class="f">${T('New password')}${passBox('fpass', 'new-password', 1)}<small>${T('At least 6 characters')}</small></label><label class="f">${T('Confirm password')}${passBox('fpass2', 'new-password', 1, 'password2')}</label><p class="err"></p><button class="btn go wide">${T('Save new password')}</button></form>
  <p class="auth-alt"><a href="#login">${T('Back to sign in')}</a></p>`) };
DO.resetPw = async v => { if (v.password !== v.password2) throw new Error(T('The two passwords do not match.')); await api('resetPassword', { phone: v.phone, otp: v.otp, password: v.password }); toast(T('Password changed. Sign in with the new one.')); go('login'); };
DO.loginRole = k => { S.loginRole = k; show(true); };
const DEMO_WHO = { passenger: 'Ananya R · 5555500001', driver: 'Manjunath K · 5555500002', officer: 'Officer Kavitha · 5555500003', admin: 'Admin · 5555500004' };
DO.pw = id => { const i = document.getElementById(id), b = document.querySelector('[data-do=pw][data-arg=' + id + ']'); if (!i) return; const on = i.type === 'password'; i.type = on ? 'text' : 'password'; if (b) b.setAttribute('aria-pressed', String(on)); i.focus(); };
const start = r => ({ passenger: 'home', driver: 'drive', officer: 'police', admin: 'police' })[r];
DO.login = async v => { const r = await api('login', v); setToken(r.token); S.tracked = null; go(start(r.me.role)); };
DO.as = async role => { if (role === 'passenger') { const l = tickets(); setToken(null); const r = await api('demoLogin', { role }); setToken(r.token); const live = l.length && activeRide(await api('trips', { tickets: l })); return go(live ? 'trip-' + live.ticket : 'home'); } const r = await api('demoLogin', { role }); setToken(r.token); go(start(r.me.role)); };
DO.logout = async () => { if (devOn() && DEV.key) { if (DEV.waiting) await devSend(); if (DEV.waiting) throw new Error(T('Some things are still waiting to be sent. Connect to the internet first, or delete them under Saved on this phone.')); await devForget().catch(() => { }); } await api('logout').catch(() => { }); setToken(null); go('home'); };
VIEWS.join = { title: 'Make an account', narrow: true, load: async () => ({}), html: () => authShell(h`<h1>${T('Create a passenger account')}</h1><form class="stack" data-do="join"><label class="f">${T('Full name')}<input id="jname" name="name" autocomplete="name" required></label><label class="f">${T('Mobile number')}${phoneBox('jphone', 'tel', minePhone())}</label>${otpBox('signup')}<label class="f">${T('Email (optional)')}<input id="jmail" name="email" type="email" autocomplete="email"></label><label class="f">${T('Password')}${passBox('jpass', 'new-password', 1)}<small>${T('At least 6 characters')}</small></label><label class="f">${T('Confirm password')}${passBox('jpass2', 'new-password', 1, 'password2')}</label><label class="check"><input type="checkbox" name="agree" required><span>${T('I agree to the terms of use and the privacy notice.')} <a href="#terms" target="_blank">${T('Terms of use')}</a> · <a href="#privacy" target="_blank">${T('Privacy notice')}</a></span></label><p class="err"></p><button class="btn go wide">${T('Create account')}</button></form><p class="auth-alt">${T('Already have an account?')} <a href="#login"><b>${T('Sign in')}</b></a></p>`) };
DO.join = async v => { if (v.password !== v.password2) throw new Error(T('The two passwords do not match.')); const r = await api('register', { name: v.name, phone: v.phone, otp: v.otp, email: v.email, password: v.password, tickets: tickets() }); setToken(r.token); toast(T('Your account is ready.')); go('home'); };
VIEWS.account = { title: 'Account', narrow: true, load: async () => ({ fav: B.me.role === 'passenger' ? await api('myFavourite') : null }), html: ({ fav }) => h`<div class="page narrow"><h1>${T('My account')}</h1><div class="card"><dl class="kv"><dt>${T('Name')}</dt><dd>${B.me.name}</dd><dt>${T('Mobile number')}</dt><dd>${B.me.phone}</dd>${B.me.role === 'officer' || B.me.role === 'admin' ? h`<dt>Role</dt><dd>${B.me.role === 'admin' ? 'Admin' : 'Traffic Police officer'}</dd><dt>Auto stands</dt><dd>${(B.me.stands || []).join(', ') || 'All stands'}</dd>` : ''}</dl></div>${fav ? h`<div class="card"><h3>${T('Your favourite driver')}</h3><div class="row">${face(fav.photo, 's')}<span class="grow">${fav.name}</span>${plate(fav.reg, 1)}</div></div>` : ''}
  <details class="card"><summary><b>${T('Change name or password')}</b></summary><form class="stack" data-do="profile"><label class="f">${T('Name')}<input id="pname" name="name" value="${B.me.name}" required></label><label class="f">${T('Current password')}<input id="pold" name="old" type="password" autocomplete="current-password"></label><label class="f">${T('New password')}<input id="pnew" name="password" type="password" autocomplete="new-password"></label><p class="err"></p><button class="btn">${T('Save')}</button></form></details><div class="card menu">${B.me.role === 'passenger' ? h`<a class="item" href="#alerts">${ic('bell')}<b class="grow">${T('Notifications')}</b>${B.unread ? h`<span class="tag yellow">${B.unread}</span>` : ''}${ic('fwd')}</a><a class="item" href="#contacts">${ic('phone')}<b class="grow">${T('Emergency contacts')}</b>${ic('fwd')}</a><a class="item" href="#safety">${ic('shield')}<b class="grow">${T('Women’s safety: helpline and SOS')}</b>${ic('fwd')}</a><a class="item" href="#favs">${ic('heart')}<b class="grow">${T('Favourites')}</b>${ic('fwd')}</a><a class="item" href="#complaints">${ic('alert')}<b class="grow">${T('My complaints')}</b>${ic('fwd')}</a>` : B.me.role === 'officer' || B.me.role === 'admin' ? h`<a class="item" href="#police-mine">${ic('list')}<b class="grow">My actions</b>${ic('fwd')}</a>` : ''}${B.me.role === 'passenger' ? deviceLink() : ''}${installLink()}<a class="item" href="#privacy">${ic('lock')}<b class="grow">${T('Privacy notice')}</b>${ic('fwd')}</a><a class="item" href="#terms">${ic('paper')}<b class="grow">${T('Terms of use')}</b>${ic('fwd')}</a></div>${B.me.role === 'passenger' ? dataCard() : ''}<button class="btn bad" data-do="logout">${T('Log out')}</button></div>` };
DO.profile = async v => { await api('profile', v); toast(T('Saved.')); show(true); };
VIEWS.alerts = { title: 'Notifications', narrow: true, live: true, load: async () => { const l = await api('notes'); if (l.some(n => !n.read)) setTimeout(() => api('notes', { read: 1 }).catch(() => { }), 1500); return l; }, html: l => h`<div class="page narrow"><h1>${T('Notifications')}</h1>${l.length ? h`<div class="list">${l.map(n => h`<a class="item" href="#${n.link || 'alerts'}">${ic(n.kind === 'alert' ? 'alert' : n.kind === 'good' ? 'ok' : 'bell')}<span class="grow">${n.text}<br><span class="mute small">${when(n.at)}</span></span></a>`)}</div>` : h`<p class="empty">${T('Nothing new.')}</p>`}</div>` };

/* ---------- favourites: rides to book again, and drivers asked first ---------- */
const sk = p => p.id || (Math.round(p.lat * 1e4) + ',' + Math.round(p.lng * 1e4));
const localRides = () => keep('favRides') || [];
const nmN = o => o ? (lang === 'kn' && o.kn) || o.en : '';
const isPassenger = () => !!B.me && B.me.role === 'passenger';
const favButtons = t => { const key = pointsOf(t).map(sk).join('>'), rideSaved = (t.fv ? t.fv.rides : localRides()).some(x => x.key === key), drvSaved = !!(t.fv && t.driver && t.fv.drivers.some(d => d.id === t.driver.id));
  return h`<button class="btn line sm grow ${rideSaved ? 'saved' : ''}" data-do="saveRide" data-arg="${t.ticket}" ${rideSaved ? raw('disabled') : ''}>${ic('heart')}${rideSaved ? T('Ride saved') : T('Save this ride')}</button>${t.driver ? isPassenger() ? h`<button class="btn line sm grow ${drvSaved ? 'saved' : ''}" data-do="saveDriver" data-arg="${t.ticket}" ${drvSaved ? raw('disabled') : ''}>${ic('heart')}${drvSaved ? T('Driver saved') : T('Save this driver')}</button>` : h`<a class="btn line sm grow" href="#login">${ic('heart')}${T('Log in to save the driver')}</a>` : ''}`; };
DO.saveRide = async ticket => { if (isPassenger()) await api('saveRide', { ticket }); else { const t = await api('trip', { ticket }), keepP = p => p.id || { lat: p.lat, lng: p.lng, en: p.en, kn: p.kn }, key = pointsOf(t).map(sk).join('>');
    keep('favRides', [{ id: Math.random().toString(36).slice(2, 8), key, from: keepP(t.from), to: keepP(t.to), stops: stopsIn(t).map(keepP), fromName: { en: t.from.en, kn: t.from.kn }, toName: { en: t.to.en, kn: t.to.kn }, at: Date.now() }, ...localRides().filter(x => x.key !== key)].slice(0, 20)); }
  toast(T('Ride saved to favourites.')); show(true); };
DO.saveDriver = async ticket => { await api('favourite', { ticket }); toast(T('Driver saved to favourites.')); show(true); };
DO.unsaveRide = async id => { if (isPassenger()) await api('unsaveRide', { id }); else keep('favRides', localRides().filter(x => x.id !== id)); toast(T('Removed.')); show(true); };
DO.unfav = async id => { await api('favourite', { driver: id, off: 1 }); toast(T('Removed.')); show(true); };
DO.rebook = async id => { const l = isPassenger() ? (await api('favs')).rides : localRides(), x = l.find(z => z.id === id); if (!x) return; const v = (o, n) => typeof o === 'object' ? { ...o, en: n.en, kn: n.kn, poi: 'place' } : o, s = S.home;
  s.from = v(x.from, x.fromName); s.fromKind = typeof x.from === 'object' ? 'poi' : null; s.to = v(x.to, x.toName); s.toKind = typeof x.to === 'object' ? 'poi' : null; s.stops = (x.stops || []).map(o => typeof o === 'object' ? { ...o, poi: 'place' } : o); s.picking = false; s.z = null; go('home'); };
VIEWS.favs = { title: 'Favourites', narrow: true, live: true, load: async () => { const f = isPassenger() ? await api('favs') : null; return { drivers: f ? f.drivers : null, rides: f ? f.rides : localRides() }; },
  html: ({ drivers, rides }) => h`<div class="page narrow"><h1 class="fav-title">${ic('heart')}${T('Favourites')}</h1>
    <section class="stack"><h2>${T('Favourite rides')}</h2>${rides.length ? h`<div class="list">${rides.map(x => h`<div class="item fav-ride"><span class="fav-dots" aria-hidden="true"><i></i><i></i></span><span class="grow"><b>${nmN(x.fromName)}</b><b>${nmN(x.toName)}</b>${stopsIn(x).length ? h`<span class="mute small">${stopsText(x).slice(3)}</span>` : ''}</span><button class="btn sm" data-do="rebook" data-arg="${x.id}">${T('Book again')}</button><button class="x-btn" data-do="unsaveRide" data-arg="${x.id}" aria-label="${T('Remove')}">×</button></div>`)}</div>` : h`<p class="empty">${T('Finish a ride and tap Save this ride to keep it here.')}</p>`}</section>
    <section class="stack"><h2>${T('Favourite drivers')}</h2>${drivers === null ? h`<div class="band"><p>${T('Log in to save drivers. Saved drivers are asked first when you book.')}</p><a class="btn" href="#login">${T('Log in')}</a></div>`
      : drivers.length ? h`<div class="list">${drivers.map(d => h`<div class="item">${face(d.photo, 's')}<span class="grow"><b>${d.name}</b><br><span class="row wrap" style="gap:6px">${plate(d.reg, 1)}<span class="mute small">${d.stars ? '★ ' + d.stars + ' · ' : ''}${d.free ? T('free now') : T('Not free now')}</span></span></span><button class="x-btn" data-do="unfav" data-arg="${d.id}" aria-label="${T('Remove')}">×</button></div>`)}</div><p class="hint">${T('Saved drivers are asked first when you book, if they are free and near.')}</p>`
      : h`<p class="empty">${T('No favourite drivers yet. After a ride, tap Save this driver.')}</p>`}</section></div>` };

/* ---------- the passenger's number on a ride ---------- */
const phoneRow = t => S.tripPhone === t.ticket ? h`<form class="card stack" data-do="setPhone" data-arg="${t.ticket}"><label class="f">${T('Your mobile number')}<input id="tphone" name="phone" type="tel" inputmode="numeric" maxlength="14" value="${t.myPhone}" required></label><p class="err"></p><button class="btn sm">${T('Save number')}</button></form>`
  : h`<div class="phone-line">${ic('phone')}<span class="grow">${T('Your number')} <b class="num">${t.myPhone}</b></span><button type="button" class="link" data-do="editTripPhone" data-arg="${t.ticket}">${T('Change')}</button></div>`;
DO.editTripPhone = x => { S.tripPhone = x; show(true); };
DO.setPhone = async (v, x) => { await api('setPhone', { ticket: x, phone: v.phone }); keep('phone', v.phone.replace(/\D/g, '').slice(-10)); S.tripPhone = null; toast(T('Number changed. The driver has the new one.')); show(true); };

/* ---------- demo ride: accept, arrive, a 5 second drive along the route, then the receipt ---------- */
let rideMap = null;
const pause = ms => new Promise(ok => setTimeout(ok, ms));
function driveAlong(m, line, ms, onStep) {
  if (!m || !window.L || line.length < 2) return pause(ms);
  const pts = line.map(p => L.latLng(p[0], p[1])), seg = [0]; for (let i = 1; i < pts.length; i++) seg.push(seg[i - 1] + pts[i - 1].distanceTo(pts[i])); const total = seg.at(-1) || 1;
  if (!m.getPane('drive')) m.createPane('drive').style.zIndex = 700;
  const car = L.marker(pts[0], { pane: 'drive', icon: L.divIcon({ className: 'car drive', html: h`<i>${CAR}</i>`.__h, iconSize: [44, 44] }), interactive: false, keyboard: false }).addTo(m);
  const trail = L.polyline([pts[0]], { color: '#ffc629', weight: 6, opacity: .95, interactive: false }).addTo(m);
  m.fitBounds(L.latLngBounds(pts), { padding: [36, 36], maxZoom: 16 });
  return new Promise(done => { const t0 = performance.now();
    const step = now => { const f = Math.min(1, (now - t0) / ms), want = f * total; let i = 1; while (i < seg.length - 1 && seg[i] < want) i++;
      const a = pts[i - 1], b = pts[i], k = seg[i] > seg[i - 1] ? (want - seg[i - 1]) / (seg[i] - seg[i - 1]) : 1, here = L.latLng(a.lat + (b.lat - a.lat) * k, a.lng + (b.lng - a.lng) * k);
      car.setLatLng(here); trail.setLatLngs([...pts.slice(0, i), here]);
      const pa = m.latLngToLayerPoint(a), pb = m.latLngToLayerPoint(b), el = car.getElement(); if (el && (pa.x !== pb.x || pa.y !== pb.y)) el.firstChild.style.transform = 'rotate(' + Math.round(Math.atan2(pb.x - pa.x, pa.y - pb.y) * 57.3) + 'deg)';
      onStep(f, (total - want) / 1000); if (f < 1) requestAnimationFrame(step); else done(); };
    requestAnimationFrame(step); });
}
DO.demoRide = async x => { const v = VIEWS.trip; S.demoRun = x; v.live = false;
  try {
    await show(true); scrollTo({ top: 0, behavior: 'smooth' }); const m0 = document.getElementById('demo-msg'); if (m0) m0.textContent = T('Searching for verified autos near you'); await pause(2600);
    await api('demoStep', { ticket: x, step: 'accept' }); await show(true); await pause(1800);
    await api('demoStep', { ticket: x, step: 'start' }); await show(true);
    const t = await api('trip', { ticket: x }), msg = document.getElementById('demo-msg'), bar = document.getElementById('demo-bar'), live = document.getElementById('demo-live'), mp = document.getElementById('map');
    await povRide(t, 10000, (f, left, along) => ({ title: T('On the way to {place}').replace('{place}', nm(nextPlace(t, along))), sub: f < .08 ? T('The ride has started.') : '' }));
    await api('demoStep', { ticket: x, step: 'end' });
  } finally { S.demoRun = null; v.live = true; }
  await show(true); scrollTo(0, 0); toast(T('You have reached. Here is your receipt.'));
};

/* ---------- the demo plays the ride by itself: a driver is found, you scan the auto, a 10 second drive, journey completed ---------- */
const FLOW = {}; let flowT = null;
const flow = t => { if (!B.demo || !t || !t.ticket) return; const k = t.ticket + ':' + t.status; if (FLOW[k]) return;
  /* A real driver has the app open: wait for him to accept. */
  if (t.status === 'requested' && t.human && !TOUR.on) { clearTimeout(flowT); flowT = setTimeout(() => { if (location.hash === '#trip-' + t.ticket) api('trip', { ticket: t.ticket }).then(flow).catch(() => { }); }, 5000); return; } FLOW[k] = 1;
  if (t.status === 'requested') setTimeout(async () => { if (!['#trip-' + t.ticket, '#tk-' + t.ticket].includes(location.hash)) { delete FLOW[k]; return; } try { if (!TOUR.on && (await api('trip', { ticket: t.ticket })).human) { delete FLOW[k]; return; } await api('demoStep', { ticket: t.ticket, step: 'accept' }); toast(T('Driver found. Your auto has arrived.')); show(true); } catch { } }, 2800);
  if (t.status === 'started') setTimeout(() => rideAnim(t.ticket), 300); };
async function rideAnim(x) { const v = VIEWS.trip; S.demoRun = x; v.live = false;
  let real = false; /* a real driver ends the ride himself, after he is paid */
  try { await show(true); const t = await api('trip', { ticket: x }), msg = document.getElementById('demo-msg'), bar = document.getElementById('demo-bar'), live = document.getElementById('demo-live'), mp = document.getElementById('map'); real = t.human && !TOUR.on;
    await povRide(t, 10000, (f, left, along) => ({ title: T('On the way to {place}').replace('{place}', nm(nextPlace(t, along))), sub: f < .08 ? T('The ride has started.') : '' }));
    if (real) return; await api('demoStep', { ticket: x, step: 'end' });
  } catch (e) { toast(e.message, true); } finally { S.demoRun = null; v.live = true; if (real) show(true); }
  await show(true); scrollTo(0, 0); toast(T('Your journey is completed')); }
const reviewForm = t => h`<form class="card stack" data-do="review" data-arg="${t.ticket}"><label class="f">${T('Write a review')}<textarea id="rv" name="comment" maxlength="300" placeholder="${T('How was the driver and the auto?')}"></textarea></label><div class="row"><button class="btn sm">${T('Send review')}</button><button type="button" class="link" data-do="skipReview" data-arg="${t.ticket}">${T('Skip')}</button></div></form>`;
DO.review = async (v, x) => { const t = await api('trip', { ticket: x }); await api('rate', { ticket: x, stars: t.rating, comment: v.comment }); toast(T('Thank you for the review.')); show(true); };
DO.skipReview = x => { S.reviewed = { ...(S.reviewed || {}), [x]: 1 }; show(true); };

/* ---------- booking sheet, laid out like a ride app ---------- */
/* Ways to pay. Card and UPI are paid in the app (demo, no real money yet); cash and pay later go to the driver. */
const PAYW = { upi: ['UPI', 'phone', 'Any UPI app', 'prepaid'], card: ['Card', 'money', 'Debit or credit card', 'prepaid'], cash: ['Cash', 'money', 'Pay the driver at the end', 'driver'], later: ['Pay later', 'clock', 'Pay after the ride', 'driver'] };
const payWith = () => PAYW[S.home.payWith] ? S.home.payWith : S.home.pay === 'driver' ? 'cash' : 'upi';
DO.payOpen = () => { document.querySelector('.pay-sheet')?.remove(); const k0 = payWith(), d = document.createElement('div'); d.className = 'pay-sheet'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', T('Choose how to pay'));
  d.innerHTML = h`<div class="ps-box"><h2>${T('Choose how to pay')}</h2>${Object.entries(PAYW).map(([k, [n, i, sub]]) => h`<button type="button" class="ps-opt" data-k="${k}" aria-pressed="${String(k === k0)}">${ic(i)}<span class="grow"><b>${T(n)}</b><span class="mute small">${T(sub)}</span></span><span class="ps-dot"></span></button>`)}<p class="hint">${T('Demo only. No real money is taken. Payments will be connected later.')}</p><button type="button" class="btn line wide ps-x">${T('Close')}</button></div>`.__h;
  d.addEventListener('click', e => { const b = e.target.closest('.ps-opt'); if (b) { S.home.payWith = b.dataset.k; S.home.pay = PAYW[b.dataset.k][3]; const n = document.getElementById('pay-name'), btn = document.querySelector('.pay-btn'); if (n) n.textContent = T(PAYW[b.dataset.k][0]); if (btn) btn.querySelector('svg').outerHTML = ic(PAYW[b.dataset.k][1]).__h; } if (b || e.target === d || e.target.closest('.ps-x')) d.remove(); });
  document.body.append(d); d.querySelector('[aria-pressed=true]').focus(); };
/* No drop yet: one big "Where are you going?" bar, the pickup under it, then saved, recent and popular places. */
const kmFromPickup = p => { const f = ptOf(S.home.from); return f && p ? Math.round(CORE.km(f, p) * 1.3 * 10) / 10 : null; };
const placeRow = (p, icon, action, arg) => { const k = kmFromPickup(p); return h`<button type="button" class="place-row" data-do="${action}" data-arg="${arg}">${ic(icon)}<span class="grow"><b>${nm(p)}</b><span class="mute small">${p.outside ? T('Outside the city') : T('Inside Shivamogga')}</span></span>${k != null ? h`<span class="mute small num">${k} km</span>` : ''}</button>`; };
const whereSheet = (fav, favRides, hires) => { const s = S.home, favs = (favRides || []).slice(0, 2), rec = recent().filter(x => typeof x === 'string' && x !== s.from).slice(0, 3), popular = ['railway', 'mcgann', 'gandhi-bazar', 'jnnce', 'vinobanagar'].filter(x => x !== s.from && !rec.includes(x)).slice(0, 5 - rec.length);
  return h`<button type="button" class="where" data-open="to">${ic('search')}<span>${T('Where are you going?')}</span></button>
    <div class="pickup-line"><i class="g" aria-hidden="true"></i><button type="button" class="pl-main" data-open="from"><span class="mute small">${T('Pickup')} · <span class="pl-change">${T('Change')}</span></span><b>${nameOf('from')}</b></button>${navigator.geolocation ? h`<button type="button" class="loc-btn" data-do="gps" data-arg="from">${ic('gps')}${T('Current location')}</button>` : ''}</div>
    ${hireLink(hires)}
    <a class="call-row" href="#call">${ic('phone')}<span class="grow"><b>${T('Book by phone call')}</b><span class="mute small">${T('The police desk books your auto')}</span></span>${ic('fwd')}</a>
    <a class="call-row" href="#leaders">${ic('trophy')}<span class="grow"><b>${T('Top rated drivers')}</b><span class="mute small">${T('See who passengers rate best')}</span></span>${ic('fwd')}</a>
    ${favs.length ? h`<div class="places"><h3>${T('Favourite rides')}</h3>${favs.map(x => h`<button type="button" class="place-row" data-do="rebook" data-arg="${x.id}">${ic('heart')}<span class="grow"><b>${nmN(x.toName)}</b><span class="mute small">${T('From')} ${nmN(x.fromName)}${stopsText(x)}</span></span></button>`)}</div>` : ''}
    <div class="places"><h3>${rec.length ? T('Saved and recent places') : T('Popular places')}</h3>${rec.map(id => placeRow(byId(id), 'clock', 'setTo', id))}${popular.map(id => placeRow(byId(id), 'mappin', 'setTo', id))}</div>
    ${!B.me && B.demo ? h`<button type="button" class="btn line wide" data-do="tour" data-arg="passenger">${ic('rides')}${T('New here? Watch a 1-minute demo')}</button>` : ''}
    ${fav ? h`<div class="card"><div class="row">${face(fav.photo, 's')}<div class="grow"><b>${T('Your favourite driver')}</b><br>${fav.name} · ${fav.reg}</div>${tag(fav.status)}</div></div>` : ''}`; };
/* Drop chosen: the route, one ride card with the fixed fare, how to pay, and Book Auto. */
const etaText = () => { const f = ptOf(S.home.from), near = f && B.stands.filter(x => x.free > 0).map(x => CORE.km(f, x)).sort((a, b) => a - b)[0]; return near == null ? T('No auto free nearby') : T('{n} min away').replace('{n}', Math.max(2, Math.round(near * 1.35 / 20 * 60) + 1)); };
/* Own auto, or one auto shared with one co-passenger at a lower fixed fare. */
const rideTypes = (q, pool) => { if (!q.shareOn) return ''; const why = q.shared ? S.home.auto ? T('Not with a chosen auto') : '' : homeStops().length ? T('Not with stops') : T('Only inside the city');
  return h`<div class="ride-types" role="group" aria-label="${T('Choose your ride')}"><button type="button" class="rt" data-do="rideType" data-arg="own" aria-pressed="${String(!pool)}">${ic('rides')}<span class="grow"><b>${T('Own auto')}</b><small>${T('Only you')}</small></span><b class="num">${rs(q.fare.total)}</b></button>
    <button type="button" class="rt" data-do="rideType" data-arg="pool" aria-pressed="${String(pool)}" ${why ? raw('disabled') : ''}>${ic('users')}<span class="grow"><b>${T('Share auto')}</b><small>${why || T('With 1 co-passenger')}</small></span>${why ? '' : h`<b class="num">${rs(q.shared.total)}</b>`}</button></div>`; };
const rideSheet = (q, qerr) => { const s = S.home, pool = !!(s.pool && q && q.shared && !s.auto), fare = q && (pool ? q.shared : q.fare), end = k => h`<div class="rs-row ${isStop(k) ? 'mid' : k}"><i aria-hidden="true"></i><button type="button" class="rs-end" data-open="${k}" id="${k}-q">${nameOf(k)}</button>${isStop(k) ? h`<button type="button" class="rs-x" data-do="dropStop" data-arg="${k.slice(4)}" aria-label="${T('Remove this stop')}">×</button>` : ''}</div>`;
  return h`<div class="route-sum"><span class="rs-ends">${planKeys().map(end)}${homeStops().length < 2 ? h`<button type="button" class="rs-add" data-open="stop${homeStops().length}">${ic('plus')}${T('Add stop')}</button>` : ''}</span><button type="button" class="rs-swap" data-do="swap" aria-label="${T('Swap from and to')}">${ic('swap')}</button></div>
    ${qerr ? h`<p class="warn red">${T(qerr)}</p>` : ''}
    ${q && q.tooFar ? h`<div class="warn red stack" style="gap:8px"><b>${T('Too far for an auto')}</b><span>${T('Choose a nearer place, or take a bus or taxi.')}</span></div>`
    : q ? h`${rideTypes(q, pool)}<div class="ride-opt"><div class="ro-head"><b>${T('Fare breakdown')}</b><span class="mute small">${q.fare.km} km${q.est ? ' ' + T('(about)') : ''} · ${etaText()}</span></div>${fareRows(fare)}</div>${pool ? h`<p class="hint">${T('We look for one co-passenger for 2 minutes. If nobody is found, you choose: keep looking, or take an own auto for {n}.').replace('{n}', rs(q.fare.total))}</p>` : ''}
      ${q.outside ? h`<p class="warn">${T('This place is outside the city. Only autos with a district permit will be sent.')}</p>` : ''}
      <button type="button" class="pay-btn" data-do="payOpen">${ic(PAYW[payWith()][1])}<span class="grow"><span class="mute small">${T('Payment')}</span><b id="pay-name">${T(PAYW[payWith()][0])}</b></span><span class="pay-ch">${T('Change')} ›</span></button>
      ${minePhone() && !s.editPhone ? h`<div class="phone-line">${ic('phone')}<span class="grow">${T('Ride updates go to')} <b class="num">${minePhone()}</b></span><button type="button" class="link" data-do="editPhone">${T('Change')}</button><input type="hidden" name="phone" value="${minePhone()}"></div>` : h`<label class="f">${T('Your mobile number')}<input id="phone" name="phone" type="tel" inputmode="numeric" autocomplete="tel" maxlength="14" value="${minePhone()}" placeholder="${T('10 digits')}" required></label>`}
      <p class="err"></p><button class="btn go wide book-btn"><span>${pool ? T('Book Share Auto') : T('Book Auto')}</span><span class="num">${rs(fare.total)}</span></button><p class="hint">${T('No account needed. The driver sees your number only during the ride.')}</p>`
    : h`<p class="hint">${T('Finding the fixed fare…')}</p>`}`; };

/* ---------- search any place in Shivamogga, online, after the app's own list ---------- */
/* Only the typed words go to the OpenStreetMap search (Photon, by Komoot): never the passenger's position, name or number. */
const GEOC = new Map(); let geoTimer = null;
async function geoSearch(q) { const k = flat(q); if (GEOC.has(k)) return GEOC.get(k); let raw;
  try { raw = MODE === 'server' ? await api('geocode', { q }) : await fetch('https://photon.komoot.io/api/?limit=8&lat=13.93&lon=75.57&bbox=75.462,13.868,75.628,14.002&q=' + encodeURIComponent(q)).then(x => x.json()).then(j => (j.features || []).map(f => ({ name: f.properties.name || f.properties.street, street: f.properties.street, district: f.properties.district || f.properties.locality, city: f.properties.city, lat: f.geometry.coordinates[1], lng: f.geometry.coordinates[0] }))); } catch { return null; }
  if (!raw) return null; const c = B.places[0];
  const l = raw.filter(x => x.name && isFinite(x.lat) && CORE.km(c, x) < 9.5).map(x => ({ en: x.name, kn: x.name, lat: +(+x.lat).toFixed(5), lng: +(+x.lng).toFixed(5), poi: 'place', sub: [x.street !== x.name ? x.street : '', x.district, x.city].filter(Boolean).join(', ') }));
  GEOC.set(k, l); return l; }
const geoRow = (o, i) => { const f = ptOf(S.home.from), km = FD.k !== 'from' && f ? Math.round(CORE.km(f, o) * 1.3 * 10) / 10 : null, far = km != null && km > B.maxKm;
  return h`<button type="button" class="fd-item" role="option" data-geo="${i}">${ic('mappin')}<span class="grow"><b>${o.en}</b><small>${o.sub || T('Shivamogga')}${km != null ? ' · ' + T('about') + ' ' + km + ' km' : ''}</small></span>${far ? h`<span class="tag red">${T('Too far')}</span>` : ''}</button>`; };
const moreGeo = q => { clearTimeout(geoTimer); const box = FD.el && FD.el.querySelector('#fd-list'); if (!box || String(q).trim().length < 3) return; const k = flat(q);
  box.insertAdjacentHTML('beforeend', h`<div id="fd-geo"><p class="fd-none small">${T('Searching more places…')}</p></div>`.__h);
  geoTimer = setTimeout(async () => { const l = await geoSearch(q), el = FD.el && FD.el.querySelector('#fd-geo'), inp = FD.el && FD.el.querySelector('#fd-' + FD.k); if (!el || !inp || flat(inp.value) !== k) return;
    if (l === null) { el.innerHTML = h`<p class="fd-none small">${T('Online search is not available right now.')}</p>`.__h; return; }
    const seen = new Set([...B.places.map(x => flat(x.en)), ...(FD.pois || []).map(x => flat(x.en))]), others = usedBy(FD.k);
    FD.geo = l.filter(o => !seen.has(flat(o.en)) && !others.some(x => same(o, x)));
    el.innerHTML = FD.geo.length ? h`<h3>${T('More places')}</h3>${FD.geo.map(geoRow)}<p class="fd-src">${T('From OpenStreetMap search')}</p>`.__h : ''; }, 450); };

/* ---------- women's safety: helplines, SOS to Traffic Police, share the ride ---------- */
const safetyLink = () => h`<a class="safety-link" href="#safety">${ic('shield')}<span class="grow"><b>${T('Women’s safety')}</b><span class="mute small">${T('Helpline numbers and SOS to Traffic Police')}</span></span><span class="safety-sos">SOS</span></a>`;
const HELP_NAMES = { '112': 'Police emergency', '181': 'Women Helpline, 24 hours', '1091': 'Women police helpline' };
VIEWS.safety = { title: 'Women’s safety', narrow: true, live: true, load: async a => { const t = a ? await api('trip', { ticket: a }).catch(() => null) : (await api('trips', { tickets: tickets() }).then(l => activeRide(l)).catch(() => null)); return { t: t && ['accepted', 'started', 'requested'].includes(t.status) ? t : null, sent: S.sos }; },
  html: ({ t, sent }) => { const nums = [B.helpline || '112', ...(B.women || ['181', '1091'])];
    return h`<div class="page narrow safety">
      <div class="safety-head">${ic('shield')}<div><h1>${T('Women’s safety')}</h1><p>${T('Help is one tap away, day and night.')}</p></div></div>
      <section class="stack"><h2>${T('Call for help')}</h2><div class="help-calls">${nums.map((n, i) => h`<a class="help-call ${i ? '' : 'first'}" href="tel:${n}">${ic('phone')}<span class="grow"><b class="num">${n}</b><span>${T(HELP_NAMES[n] || 'Helpline')}</span></span><span class="help-tap">${T('Call')}</span></a>`)}</div></section>
      <section class="card stack sos-card"><h2>${T('Send an SOS to Traffic Police')}</h2>
        ${sent ? h`<p class="warn good">${T('SOS sent. An officer has been alerted.')} <b class="num">${sent.ref}</b>${sent.officer ? ' · ' + sent.officer : ''}</p><p class="hint">${T('Stay on the line with 112 if you are in danger. You can follow this in My complaints.')}</p>${(sent.contacts || []).length ? h`<b>${T('Tell your emergency contact')}</b>${contactRows(sent.contacts, contactMsg(t, shareLink(sent.share), 1))}` : ''}`
          : h`<p>${t ? T('The police get your ride, the driver, the auto number and your location.') : T('The police get your number and your location.')}</p>${t ? h`<p class="mute small">${nm(t.from)} → ${nm(t.to)}${t.driver ? ' · ' + t.driver.name + ' · ' + t.driver.reg : ''}</p>` : ''}
          ${!t && !minePhone() ? h`<label class="f">${T('Your mobile number')}<input id="sphone" name="sphone" type="tel" inputmode="numeric" maxlength="14"></label>` : ''}
          <button class="btn bad wide sos-btn" data-do="sos" data-arg="${t ? t.ticket : ''}" data-sure="${T('Send SOS?')}">${ic('alert')}${T('Send SOS now')}</button><p class="hint">${T('Tap twice to send. Use it when you feel unsafe.')}</p>`}
      </section>
      ${t ? h`<button class="btn line wide" data-do="shareRide" data-arg="${t.ticket}">${ic('share')}${T('Share my ride with family')}</button>` : ''}
      ${B.me && B.me.role === 'passenger' ? h`<a class="quick" href="#contacts">${ic('phone')}<span class="grow"><b>${T('Emergency contacts')}</b><span class="small mute">${T('People who get your live ride')}</span></span>${ic('fwd')}</a>` : ''}
      <section class="card stack"><h3>${T('Stay safe in an auto')}</h3><ul class="safe-tips"><li>${T('Before you get in, scan the QR: check the driver photo and the auto number.')}</li><li>${T('Share your ride with family or a friend.')}</li><li>${T('Sit in the back seat and keep your phone with you.')}</li><li>${T('If the driver takes a wrong route or behaves badly, send an SOS or call 112.')}</li></ul></section>
    </div>`; } };
DO.sos = async x => { const where = await new Promise(ok => { if (!navigator.geolocation || !window.isSecureContext) return ok(null); navigator.geolocation.getCurrentPosition(q => ok({ lat: q.coords.latitude, lng: q.coords.longitude }), () => ok(null), { timeout: 4000, maximumAge: 60000 }); });
  const ph = document.getElementById('sphone'), r = await api('sos', { ticket: x || '', phone: (ph && ph.value) || minePhone(), lat: where ? where.lat : null, lng: where ? where.lng : null });
  if (r.key) addKey(r.key); S.sos = r; toast(T('SOS sent. An officer has been alerted.')); show(true); };
