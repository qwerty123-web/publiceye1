/* Shared helpers: safe HTML, language, talking to the server, photos, camera, map. */
'use strict';
const VIEWS = {}, DO = {};
let B = null, photos = {}, S = { home: { from: 'bus-stand', to: '', people: 1, pay: 'prepaid' } };
const MODE = document.querySelector('meta[name=app-mode]').content;

/* Everything placed in h`...` is escaped, except other h`...` pieces. */
const esc = v => String(v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const put = v => v == null || v === false || v === true ? '' : Array.isArray(v) ? v.map(put).join('') : v.__h !== undefined ? v.__h : esc(v);
const raw = s => ({ __h: s });
const h = (s, ...v) => raw(s.reduce((o, x, i) => o + x + (i < v.length ? put(v[i]) : ''), ''));

const mem = {};
const keep = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem('ma-' + k)); v === null ? localStorage.removeItem('ma-' + k) : localStorage.setItem('ma-' + k, JSON.stringify(v)); } catch { if (v === undefined) return mem[k]; mem[k] = v; } };
const keepTab = (k, v) => { try { if (v === undefined) return sessionStorage.getItem('ma-' + k); v === null ? sessionStorage.removeItem('ma-' + k) : sessionStorage.setItem('ma-' + k, v); } catch { if (v === undefined) return mem['t' + k]; mem['t' + k] = v; } };

let lang = keep('lang') || 'en';
const T = s => lang === 'kn' && KN[s] || s;
const nm = p => p ? (lang === 'kn' && p.kn) || p.en : '';
const rs = n => '₹' + Number(n || 0).toLocaleString('en-IN');
const loc = () => lang === 'kn' ? 'kn-IN' : 'en-IN';
const when = t => t ? new Date(t).toLocaleString(loc(), { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '';
const clock = t => t ? new Date(t).toLocaleTimeString(loc(), { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit' }) : '';
const day = d => d ? new Date(d.length > 10 ? d : d + 'T12:00:00+05:30').toLocaleDateString(loc(), { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric' }) : '';
const ago = t => { const m = Math.max(0, Math.round((Date.now() - t) / 6e4)); return m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : (m < 2160 ? '1 day ago' : Math.round(m / 1440) + ' days ago'); };

const PATHS = {
  trophy: '<path d="M7 4h10v5a5 5 0 01-10 0zM7 5H4c0 4 1 5 3.500 5.500M17 5h3c0 4-1 5-3.500 5.500M12 14v4M8 20h8"/>', plus: '<path d="M12 5v14M5 12h14"/>', users: '<path d="M9 12a4 4 0 100-8 4 4 0 000 8zM2 20c0-3.500 3-5.500 7-5.500s7 2 7 5.500M16 4.500a4 4 0 010 7M18 15c2.500.8 4 2.500 4 5"/>', get: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>', home: '<path d="M4 11l8-7 8 7v9h-6v-6h-4v6H4z"/>', back: '<path d="M15 5l-7 7 7 7"/>', fwd: '<path d="M9 5l7 7-7 7"/>', msg: '<path d="M4 5h16v11H9l-5 4z"/>', lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/>', eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>', mappin: '<path d="M12 21s7-6.2 7-11.5a7 7 0 00-14 0C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>', moon: '<path d="M20 14.500A8.500 8.500 0 119.500 4a7 7 0 0010.500 10.500z"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/><path d="M3 17l9 5 9-5"/>', rides: '<path d="M4 7h16v4a2 2 0 000 4v3H4v-3a2 2 0 000-4z"/><path d="M14 7v11"/>', scan: '<path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4"/><path d="M8 8h3v3H8zM13 13h3v3h-3zM8 14v2M14 8h2"/>', alert: '<path d="M12 4l9 16H3z"/><path d="M12 10v5M12 17.500v.1"/>', stand: '<path d="M12 21s7-6 7-12a7 7 0 00-14 0c0 6 7 12 7 12z"/><circle cx="12" cy="9" r="2.500"/>', bell: '<path d="M6 16V11a6 6 0 0112 0v5l2 2H4zM10 21h4"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 4-7 8-7s8 2 8 7"/>', phone: '<path d="M5 4h4l2 5-3 2a12 12 0 005 5l2-3 5 2v4a1 1 0 01-1 1C11 20 4 13 4 5a1 1 0 011-1z"/>', share: '<circle cx="6" cy="12" r="2.500"/><circle cx="18" cy="6" r="2.500"/><circle cx="18" cy="18" r="2.500"/><path d="M8.300 11l7.400-4M8.300 13l7.400 4"/>', ok: '<circle cx="12" cy="12" r="9"/><path d="M8 12.500l3 3 5.500-6"/>', no: '<circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/>', swap: '<path d="M8 4v16M8 20l-3-3M8 20l3-3M16 20V4M16 4l-3 3M16 4l3 3"/>', gps: '<circle cx="12" cy="12" r="5"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/>', money: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M9 9h6M9 12h6M9 9c5 0 5 5 0 5l4 3"/>', refuse: '<circle cx="12" cy="12" r="9"/><path d="M6 6l12 12"/>', person: '<path d="M12 3a3 3 0 110 6 3 3 0 010-6zM5 21c0-7 3-10 7-10s7 3 7 10"/><path d="M17 4l4 4M21 4l-4 4"/>', speed: '<path d="M4 17a8 8 0 1116 0"/><path d="M12 17l4-6"/>', bag: '<path d="M5 9h14l1 11H4zM9 9V7a3 3 0 016 0v2"/>', more: '<circle cx="5" cy="12" r="1.200"/><circle cx="12" cy="12" r="1.200"/><circle cx="19" cy="12" r="1.200"/>', cam: '<path d="M4 8h4l2-3h4l2 3h4v11H4z"/><circle cx="12" cy="13" r="3.500"/>', list: '<path d="M9 6h11M9 12h11M9 18h11M4 6h1M4 12h1M4 18h1"/>', chart: '<path d="M4 20h16M7 20v-7M12 20V5M17 20v-10"/>', paper: '<path d="M6 3h8l4 4v14H6zM9 12h6M9 16h6"/>', shield: '<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/><path d="M8.500 12l2.500 2.500 4.500-5"/>', gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.200 2.200M16.200 16.200l2.200 2.200M18.400 5.600l-2.200 2.200M7.800 16.200l-2.200 2.200"/>', heart: '<path d="M12 20S4 15 4 9a4 4 0 018-1 4 4 0 018 1c0 6-8 11-8 11z"/>' };
/* The logo: a shield with a tick. icon.svg is the same drawing on a green tile. */
const LOGO = raw('<svg class="logo" viewBox="12 8 40 48" aria-hidden="true"><path d="M32 9l19 7v14c0 12-8 20-19 25-11-5-19-13-19-25V16z" fill="#ffc629"/><path d="M23 32l7 7 12-14" fill="none" stroke="#07412a" stroke-width="5.500" stroke-linecap="round" stroke-linejoin="round"/></svg>');
const ic = n => raw(`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${PATHS[n] || PATHS.more}</svg>`);
const STAR = raw('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.500l2.900 6.200 6.800.8-5 4.700 1.300 6.700-6-3.300-6 3.300 1.300-6.700-5-4.700 6.800-.8z"/></svg>');
const AUTO = raw('<svg viewBox="0 0 300 196" aria-hidden="true"><ellipse cx="150" cy="184" rx="136" ry="9" fill="#04301e"/><path d="M34 98C34 44 58 20 112 18h76c26 0 40 14 50 40l14 40z" fill="#ffc629"/><path d="M34 98c0-26 5-44 16-57 44 5 124 4 172-2 7 8 12 18 16 29l14 30z" fill="#f2b20d"/><path d="M58 96c0-24 6-40 20-44h40v44zM132 52h42v44h-42z" fill="#173529"/><path d="M190 52h22c10 8 16 24 20 44h-42z" fill="#bfe3ee"/><path d="M212 52l-16 44h10l14-37z" fill="#fff" opacity=".6"/><circle cx="154" cy="70" r="11" fill="#8d5a3b"/><path d="M143 67c0-15 22-15 22 0-6-4-16-4-22 0z" fill="#1d1714"/><path d="M136 97c0-12 8-15 18-15 11 0 18 5 21 15z" fill="#b9935a"/><path d="M26 96h226c14 5 24 17 27 34l3 22H26c-6 0-9-4-9-10v-34c0-8 3-12 9-12z" fill="#178a57"/><path d="M17 128h262l3 24H26c-6 0-9-4-9-10z" fill="#0f7046"/><path d="M26 96h226l5 3v7H18c1-7 3-10 8-10z" fill="#ffc629"/><path d="M119 106h62v46h-62z" fill="#0c3a27"/><path d="M119 128h40c7 0 9 4 9 10v14h-49z" fill="#5c3a26"/><rect x="34" y="114" width="70" height="21" rx="3" fill="#ffc629" stroke="#111" stroke-width="2"/><text x="69" y="130" text-anchor="middle" font-family="Baloo,sans-serif" font-size="15" font-weight="700" fill="#111">KA 14</text><path d="M198 113h28v28h-28z" fill="#fff"/><path d="M202 117h8v8h-8zM214 117h8v8h-8zM202 129h8v8h-8zM214 129h3v3h-3zM219 134h3v3h-3z" fill="#111"/><circle cx="268" cy="121" r="8" fill="#fff6d2" stroke="#07412a" stroke-width="3"/><path d="M34 152a34 34 0 0168 0zM222 152a32 32 0 0162 0z" fill="#07412a"/><g fill="#1a211d"><circle cx="68" cy="158" r="25"/><circle cx="253" cy="158" r="25"/></g><g fill="#cfd6d2"><circle cx="68" cy="158" r="11"/><circle cx="253" cy="158" r="11"/></g><g fill="#6b7871"><circle cx="68" cy="158" r="4"/><circle cx="253" cy="158" r="4"/></g></svg>');

const STAT = { active: ['green', 'Verified'], expired: ['yellow', 'Papers expired'], suspended: ['red', 'Suspended'], pending: ['yellow', 'Being checked'], rejected: ['red', 'Not approved'], unknown: ['red', 'Not registered'],
  requested: ['yellow', 'Finding auto'], pooling: ['yellow', 'Finding a co-passenger'], far_ask: ['yellow', 'Waiting for you'], accepted: ['yellow', 'Auto coming'], started: ['green', 'On the way'], completed: ['green', 'Finished'], cancelled: ['', 'Cancelled'], no_driver: ['red', 'No auto free'],
  new: ['red', 'New'], review: ['yellow', 'Being checked'], resolved: ['green', 'Solved'], dismissed: ['', 'Closed'], approved: ['green', 'Approved'], pass: ['green', 'Passed'], fail: ['red', 'Problems found'] };
const tag = s => { const [c, t] = STAT[s] || ['', s]; return h`<span class="tag ${c}">${T(t)}</span>`; };
const LEVEL = { red: 'Urgent', yellow: 'Soon', green: 'Normal' };
const level = l => h`<span class="tag ${l}">${LEVEL[l]}</span>`;
const plate = (r, s) => h`<span class="plate ${s ? 's' : ''}">${r || '?'}</span>`;
/* Shown to passengers wherever a driver is shown: the three best rated of the last 30 days. */
const topTag = d => d && d.rank ? h`<span class="top-tag">${ic('trophy')}${d.rank === 1 ? T('Highest rated') : T('Top rated')} #${d.rank}</span>` : '';
const face = (p, c) => p ? h`<img class="face ${c || ''}" src="${p}" alt="">` : h`<span class="face ${c || ''}"></span>`;
const options = (list, sel) => list.map(([v, t]) => h`<option value="${v}" ${v === sel ? raw('selected') : ''}>${t}</option>`);
const photoField = (name, label, cam) => h`<label class="photo ${photos[name] ? 'ok' : ''}">${photos[name] ? h`<img src="${photos[name]}" alt="">` : ic('cam')}<span><b>${label}</b><br><span class="hint">${photos[name] ? T('Tap to change') : T('Tap to add a photo')}</span></span><input type="file" accept="image/*" ${cam ? raw('capture="' + cam + '"') : ''} data-photo="${name}" aria-label="${label}"></label>`;
const fareRows = f => { const day = f.minFare + (f.more || 0); return h`<dl class="kv num fare-rows"><dt>${T('Base fare')}<small>${T('First {n} km').replace('{n}', f.minKm)}</small></dt><dd>${rs(f.minFare)}</dd>${f.moreKm > 0 ? h`<dt>${T('Distance charge')}<small>${f.moreKm} km × ${rs(f.perKm)} ${T('per km')}</small></dt><dd>${rs(f.more)}</dd>` : ''}${f.night ? h`<dt class="sub">${T('Day fare')}</dt><dd class="sub">${rs(day)}</dd><dt>${T('Night ride')} × ${f.nightTimes}<small>${f.nightFrom ? f.nightFrom + '–' + f.nightTo + ' · ' : ''}${rs(day)} × ${f.nightTimes} = ${rs(day + f.nightAdd)}</small></dt><dd>+ ${rs(f.nightAdd)}</dd>` : ''}${f.luggage ? h`<dt>${T('Luggage')}</dt><dd>+ ${rs(f.luggage)}</dd>` : ''}${f.pickup ? h`<dt>${T('Far pickup fee')}${f.pickupKm ? h`<small>${f.pickupKm} km ${T('to reach you')}</small>` : ''}</dt><dd>+ ${rs(f.pickup)}</dd>` : ''}${f.ret ? h`<dt>${T('Empty return charge')}<small>${f.retKm} km</small></dt><dd>+ ${rs(f.ret)}</dd>` : ''}${f.shareOff ? h`<dt>${T('Shared auto')}<small>${f.sharePct}% ${T('less')}</small></dt><dd class="off">− ${rs(f.shareOff)}</dd>` : ''}${f.waiting ? h`<dt>${T('Waiting charge')}<small>${f.waitMin} ${T('min')}</small></dt><dd>+ ${rs(f.waiting)}</dd>` : ''}<dt class="tot">${T('Total fare')}</dt><dd class="tot">${rs(f.total)}</dd></dl>`; };

let toastT; const toast = (m, bad) => { const e = document.getElementById('toast'); e.textContent = m; e.className = 'on' + (bad ? ' bad' : ''); clearTimeout(toastT); toastT = setTimeout(() => e.className = '', bad ? 6000 : 3500); };

/* ---------- server, or the same rules inside the page (browser demo) ---------- */
const token = () => keepTab('token') || null;
const setToken = t => { if (t) { keepTab('token', t); keepTab('out', null); keep('token', t); } else { if (keep('token') === token()) keep('token', null); keepTab('token', null); keepTab('out', '1'); } };
if (!token() && !keepTab('out') && keep('token')) keepTab('token', keep('token'));
let local = null, api, onChange = () => { };
if (MODE === 'browser') {
  const KEY = 'pe-db', read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  let saveT; const save = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(Object.entries(local._db).map(([c, m]) => [c, [...m.values()]])))); } catch { } }, 60); };
  local = CORE.createCore({ geo: PLACES, net: self.ROADNET, demoDriverFirst: true, seed: SEED, demo: true, hash: x => btoa(unescape(encodeURIComponent(x))), verify: (p, k) => btoa(unescape(encodeURIComponent(p))) === k, digest: x => x, store: { load: read, put() { }, del() { }, begin() { }, commit() { if (local) save(); }, rollback() { } } });
  save(); local.watch(() => { save(); onChange(); }); setInterval(() => local.tick(), 3000);
  addEventListener('storage', e => { if (e.key === KEY) local.reload(); });
  api = async (n, a) => JSON.parse(JSON.stringify(local.call(n, a || {}, token())));
} else {
  api = async (n, a, op) => { const staff = keep('staff'), body = staff && /^(login|demoLogin|otpLogin)$/.test(n) ? { ...a, code: staff } : a, offline = () => { const e = new Error(T('No connection. Check your internet and try again.')); e.net = true; return e; }; let r; try { r = await fetch('api/' + n, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(op ? { 'X-Op': op } : {}), ...(token() ? { Authorization: 'Bearer ' + token() } : {}) }, body: JSON.stringify(body || {}) }); } catch { throw offline(); } const j = await r.json().catch(() => null); if (!j) { if (r.status >= 502 && r.status <= 504) throw offline(); throw new Error(T('Something went wrong. Try again.')); } if (r.status === 428) { const code = await askStaff(j.error); if (code) { keep('staff', code); return api(n, a, op); } keep('staff', null); throw new Error(T(j.error)); } if (!r.ok) { const e = new Error(T(j.error)); e.code = r.status; if (r.status === 401 && token() && n !== 'login') { setToken(null); } throw e; } return j.ok; };
  let last = 0; const es = new EventSource('api/events'); es.onmessage = e => { if (+e.data !== last) { const first = !last; last = +e.data; if (!first) onChange(); } };
}

/* ---------- photos: made smaller on the phone before sending ---------- */
async function shrink(file, max = 1000) {
  const url = URL.createObjectURL(file); try { const im = new Image(); await new Promise((ok, no) => { im.onload = ok; im.onerror = () => no(new Error(T('This photo cannot be opened. Try another one.'))); im.src = url; }); const k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.max(1, im.width * k | 0); c.height = Math.max(1, im.height * k | 0); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); return { url: c.toDataURL('image/jpeg', .78), canvas: c }; } finally { URL.revokeObjectURL(url); }
}

/* ---------- QR ---------- */
const baseUrl = () => { const l = location; if (['localhost', '127.0.0.1'].includes(l.hostname) && B && B.lan) return B.lan + '/'; return l.origin + l.pathname; };
const qrText = t => MODE === 'browser' ? 'PUBLIC-EYE:' + t : baseUrl() + '#v-' + t;
const qrSvg = t => { const q = qrcode(0, 'M'); q.addData(qrText(t)); q.make(); return raw(q.createSvgTag({ cellSize: 4, margin: 8, scalable: true })); };
const qrToken = s => { const m = /(?:#v-|PUBLIC-EYE:)([0-9a-f]{16,40})/i.exec(s || ''); return m && m[1].toLowerCase(); };
const readCanvas = c => { const x = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height), r = jsQR(x.data, c.width, c.height); return r && r.data; };
const canCam = () => window.isSecureContext && navigator.mediaDevices && navigator.mediaDevices.getUserMedia;
let camStop = () => { };
async function startCam(video, found) {
  const st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); let on = true, busyScan = false; const c = document.createElement('canvas');
  camStop = () => { on = false; st.getTracks().forEach(t => t.stop()); camStop = () => { }; }; video.srcObject = st; await video.play();
  const loop = () => { if (!on) return; if (video.videoWidth && !busyScan) { busyScan = true; const k = 560 / Math.max(video.videoWidth, video.videoHeight); c.width = video.videoWidth * k; c.height = video.videoHeight * k; c.getContext('2d', { willReadFrequently: true }).drawImage(video, 0, 0, c.width, c.height); const s = readCanvas(c); busyScan = false; if (s) { const t = qrToken(s); if (t) { camStop(); navigator.vibrate && navigator.vibrate(80); return found(t); } toast(T('This is not an auto QR code.'), true); } } setTimeout(loop, 140); }; loop();
}

/* ---------- map ---------- */
const CITY = [[13.868, 75.462], [14.002, 75.628]];
const roadPath = key => { const s = (window.ROADS || {})[key], out = []; if (!s) return null; let i = 0, y = 0, x = 0; const next = () => { let r = 0, k = 0, c; do { c = s.charCodeAt(i++) - 63; r |= (c & 31) << k; k += 5; } while (c >= 32); return r & 1 ? ~(r >> 1) : r >> 1; }; while (i < s.length) { y += next(); x += next(); out.push([y / 1e5, x / 1e5]); } return out; };
/* The map stays inside Shivamogga. Without internet it draws the main roads itself. */
/* Map look: street (OpenStreetMap), satellite photos with road and place names (Esri), or a simple clean map (Esri). */
const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/';
const TILES = { street: [['https://tile.openstreetmap.org/{z}/{x}/{y}.png', '']], satellite: [[ESRI + 'World_Imagery/MapServer/tile/{z}/{y}/{x}', '© Esri, Maxar'], [ESRI + 'Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}', ''], [ESRI + 'Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', '']], simple: [[ESRI + 'World_Street_Map/MapServer/tile/{z}/{y}/{x}', '© Esri']] };
function mapPicker(m, use) {
  const C = L.Control.extend({ onAdd() {
    const now = TILES[keep('maps')] ? keep('maps') : 'street', d = L.DomUtil.create('div', 'maptype');
    d.innerHTML = h`<button type="button" class="mt-open" aria-label="${T('Map type')}" aria-expanded="false">${ic('layers')}</button><div class="mt-list" hidden>${[['street', T('Street')], ['satellite', T('Satellite')], ['simple', T('Simple')]].map(([k, n]) => h`<button type="button" data-k="${k}" aria-pressed="${String(k === now)}"><i class="mt-${k}"></i>${n}</button>`)}</div>`.__h;
    L.DomEvent.disableClickPropagation(d); L.DomEvent.disableScrollPropagation(d);
    const list = d.querySelector('.mt-list'), open = d.querySelector('.mt-open'), shut = v => { list.hidden = v; open.setAttribute('aria-expanded', String(!v)); };
    d.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b === open) return shut(!list.hidden); use(b.dataset.k); list.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); shut(true); });
    m.on('click movestart', () => shut(true)); return d; } });
  new C({ position: 'topright' }).addTo(m);
}
function drawMap(el, pins, line, o = {}) {
  if (!el || !window.L) return;
  /* A live screen can run its map step again on the same page: keep the map that is already there. */
  if (el._peMap) return el._peMap; const city = L.latLngBounds(CITY), full = o.pad !== undefined, m = L.map(el, { scrollWheelZoom: !!o.wheel, zoomControl: !full, attributionControl: !full, maxBounds: city, maxBoundsViscosity: 1 }), pad = o.pad || [0, 0, 0, 0];
  if (full) { L.control.attribution({ position: 'topright', prefix: false }).addTo(m); if (o.zoom) L.control.zoom({ position: o.zoom }).addTo(m); } else m.attributionControl.setPrefix(false); m.attributionControl.addAttribution('© OpenStreetMap');
  m.setMinZoom(full ? 12 : Math.min(13, Math.max(12, m.getBoundsZoom(city, true)))); if (o.view) m.setView(o.view[0], o.view[1], { animate: false }); else m.fitBounds(L.latLngBounds(line || pins.map(p => [p.lat, p.lng])), full ? { paddingTopLeft: [pad[0] + 44, pad[1] + 44], paddingBottomRight: [pad[2] + 44, pad[3] + 44], maxZoom: 15 } : { padding: [44, 44], maxZoom: 15 });
  let plain = false; const roads = () => { if (plain) return; plain = true; const all = Object.keys(window.ROADS || {}).map(roadPath); L.polyline(all, { color: '#b9c8bd', weight: 7, interactive: false }).addTo(m).bringToBack(); const top = L.polyline(all, { color: '#fff', weight: 4, interactive: false }).addTo(m); if (way) way.bringToFront(); marks.forEach(k => k.bringToFront && k.bringToFront()); return top; };
  if (line && !o.lineColor) L.polyline(line, { color: '#fff', weight: 11, opacity: .95, interactive: false }).addTo(m);
  const way = line && L.polyline(line, { color: o.lineColor || '#0b5d3b', weight: 6, dashArray: o.lineColor ? '10 10' : null }).addTo(m);
  const marks = pins.map(p => { const k = p.n === undefined ? L.circleMarker([p.lat, p.lng], { radius: 11, color: '#14231b', weight: 3, fillColor: p.color || '#ffc629', fillOpacity: 1 }) : L.marker([p.lat, p.lng], { icon: L.divIcon({ className: 'free', html: String(+p.n), iconSize: [28, 28] }), alt: p.text }); k.addTo(m).bindTooltip(p.text, { permanent: true, direction: 'top', className: 'pin' }); if (p.go) k.on('click', p.go); return k; });
  { let tiles = []; const use = k => { if (!TILES[k]) k = 'street'; tiles.forEach(t => m.removeLayer(t)); tiles = TILES[k].map(([url, by]) => L.tileLayer(url, { maxZoom: 18, subdomains: 'abcd', attribution: by }).on('tileerror', roads).addTo(m)); keep('maps', k); }; use(keep('maps')); mapPicker(m, use); }
  /* Put each label on the side of its pin where it covers no other label, pin or edge. */
  const place = () => { const size = m.getSize(), over = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1])), out = b => Math.max(0, pad[0] + 4 - b[0]) + Math.max(0, b[2] - size.x + pad[2] + 4) + Math.max(0, pad[1] + 4 - b[1]) + Math.max(0, b[3] - size.y + pad[3] + 4);
    const it = marks.map(k => { const q = m.latLngToContainerPoint(k.getLatLng()), e = k.getTooltip().getElement(); return { q, w: e.offsetWidth, h: e.offsetHeight, pin: [q.x - 14, q.y - 14, q.x + 14, q.y + 14] }; });
    let top = null; for (let first = 0; first < it.length; first++) { it.forEach(o => { o.b = null; }); for (let turn = 0; turn < 4; turn++) for (let j0 = 0; j0 < it.length; j0++) { const i = (first + j0) % it.length, o = it[i], { q, w, h: hh } = o, g = 18; let best = null;
      for (const [dir, dx, dy] of [['top', 0, -g], ['bottom', 0, g], ['right', g, 0], ['left', -g, 0]]) for (const s of dx ? [0, -12, 12] : [0, -w / 3, w / 3, -w * .44, w * .44]) { const x = dx ? (dx > 0 ? q.x + g : q.x - g - w) : q.x - w / 2 + s, y = dx ? q.y - hh / 2 + s : dy > 0 ? q.y + g : q.y - g - hh, b = [x, y, x + w, y + hh];
        const cost = it.reduce((n, u, j) => j === i ? n : n + 6 * over(b, u.pin) + (u.b ? over(b, u.b) : 0), 0) + 1e3 * out(b) + (full ? 0 : over(b, [0, 0, 52, 84])) + over(b, [size.x - pad[2] - 58, pad[1], size.x, pad[1] + (full ? 84 : 58)]); if (!best || cost < best.cost) best = { cost, b, dir, off: [dx + (dx ? 0 : s), dy + (dx ? s : 0)] }; }
      Object.assign(o, best); }
      const sum = it.reduce((n, o) => n + o.cost, 0); if (!top || sum < top.sum) top = { sum, at: it.map(o => ({ dir: o.dir, off: o.off })) }; if (!sum) break; }
    marks.forEach((k, i) => { const t = k.getTooltip(); t.options.direction = top.at[i].dir; t.options.offset = L.point(top.at[i].off); t.update(); }); };
  place(); m.on('zoomend resize', place); el._peMap = m; return m;
}
/* The road line of a trip: the road network path, or the saved road between two listed places, or a straight line. */
const legLine = (x, y, path) => { const back = roadPath((y.id || '') + '|' + (x.id || '')); return path || roadPath((x.id || '') + '|' + (y.id || '')) || (back && back.slice().reverse()) || [[x.lat, x.lng], [y.lat, y.lng]]; };
const stopsIn = t => t.stops || [], pointsOf = t => [t.from, ...stopsIn(t), t.to];
const legsOf = t => { const P = pointsOf(t); return P.slice(1).map((y, i) => legLine(P[i], y, P.length > 2 ? t.path && t.path.legs && t.path.legs[i] : t.path)); };
const routeLine = t => legsOf(t).flat();
/* The next place on a trip with stops, after "along" metres of its road. */
const nextPlace = (t, along) => { const P = pointsOf(t), L2 = legsOf(t); let n = 0; for (let i = 0; i < L2.length - 1; i++) { for (let j = 1; j < L2[i].length; j++) n += L.latLng(L2[i][j - 1]).distanceTo(L2[i][j]); if (along < n) return P[i + 1]; } return t.to; };
const tripPins = t => [{ ...t.from, text: nm(t.from), color: '#1b9a5c' }, ...stopsIn(t).map(x => ({ ...x, text: nm(x), color: '#ffc629' })), { ...t.to, text: nm(t.to), color: '#d6352a' }];
const stopsText = t => stopsIn(t).length ? ' · ' + (stopsIn(t).length > 1 ? T('2 stops') : T('1 stop')) : '';
const tripMap = t => { const el = document.getElementById('map'); if (el && t.from && isFinite(t.from.lat) && t.to && isFinite(t.to.lat)) return drawMap(el, tripPins(t), routeLine(t)); };
const share = async (title, text, url) => { const full = text + (url ? '\n' + url : ''); if (MODE === 'server' && navigator.share) { try { await navigator.share({ title, text, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(full); } catch { const a = document.createElement('textarea'); a.value = full; document.body.append(a); a.select(); const ok = document.execCommand('copy'); a.remove(); if (!ok) return toast(T('Could not copy. Please try again.'), true); } toast(T('Copied. Paste it in WhatsApp or SMS.')); };
const tickets = () => keep('tickets') || [], addTicket = t => keep('tickets', [t, ...tickets().filter(x => x !== t)].slice(0, 50));
const ckeys = () => keep('ckeys') || [], addKey = k => keep('ckeys', [k, ...ckeys()].slice(0, 50));
const go = x => { if (location.hash === '#' + x) show(true); else location.hash = x; };

/* ---------- full screen ride view: the camera follows behind the auto along the road, like riding behind it ---------- */
const REAR = raw('<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21" fill="#fff"/><circle cx="24" cy="24" r="21" fill="none" stroke="#0003"/><path d="M24 9l11 28-11-6-11 6z" fill="#1a73e8"/></svg>');
function povRide(t, ms, hud) {
  if (!window.L) return new Promise(ok => setTimeout(ok, ms));
  const line = routeLine(t), P = line.map(q => L.latLng(q[0], q[1])), seg = [0]; for (let i = 1; i < P.length; i++) seg.push(seg[i - 1] + P[i - 1].distanceTo(P[i])); const total = seg.at(-1) || 1;
  const box = document.createElement('div'); box.className = 'pov'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', T('Ride in full screen'));
  box.innerHTML = h`<div class="pov-sky"></div><div class="pov-stage"><div class="pov-tilt"><div class="pov-map"></div></div></div><span class="pov-auto">${REAR}</span>
    <div class="pov-hud"><b class="pov-title"></b><span class="pov-sub small"></span></div>
    <div class="pov-foot"><div class="pov-bar"><i></i></div><div class="row"><span class="grow"><b>${nm(t.to)}</b><br><span class="small pov-left"></span></span>${t.driver && t.driver.reg ? plate(t.driver.reg, 1) : t.reg ? plate(t.reg, 1) : ''}<button type="button" class="btn line sm pov-x">${T('Exit full screen')}</button></div></div>`.__h;
  document.body.append(box); document.body.classList.add('pov-on');
  const mapEl = box.querySelector('.pov-map'), tilt = box.querySelector('.pov-tilt'), m = drawMap(mapEl, tripPins(t).slice(1), line, { pad: [0, 0, 0, 0], view: [P[0], 17] });
  const trail = m && L.polyline([P[0]], { color: '#ffc629', weight: 9, opacity: .95, interactive: false }).addTo(m);
  const brg = (a, b) => Math.atan2((b.lng - a.lng) * Math.cos(a.lat * Math.PI / 180), b.lat - a.lat) * 180 / Math.PI;
  let rot = P.length > 1 ? brg(P[0], P[1]) : 0, shut = false;
  const close = () => { if (shut) return; shut = true; box.remove(); document.body.classList.remove('pov-on'); };
  box.querySelector('.pov-x').onclick = close; addEventListener('hashchange', close, { once: true });
  return new Promise(done => { const t0 = performance.now();
    const step = now => { const f = Math.min(1, (now - t0) / ms), want = f * total; let i = 1; while (i < seg.length - 1 && seg[i] < want) i++;
      const a = P[i - 1], b = P[i], k = seg[i] > seg[i - 1] ? (want - seg[i - 1]) / (seg[i] - seg[i - 1]) : 1, here = L.latLng(a.lat + (b.lat - a.lat) * k, a.lng + (b.lng - a.lng) * k);
      /* look a little ahead on the road, so turns are smooth */
      let j = i, ahead = want + 40; while (j < seg.length - 1 && seg[j] < ahead) j++; const want2 = brg(here, P[j]); if (here.distanceTo(P[j]) > 3) { let d = ((want2 - rot + 540) % 360) - 180; rot += d * .08; }
      if (!shut && m) { m.setView(here, 17, { animate: false }); trail.setLatLngs([...P.slice(0, i), here]); tilt.style.setProperty('--rot', (-rot).toFixed(2) + 'deg'); }
      if (!shut) { const x = hud(f, total - want, want) || {}; box.querySelector('.pov-title').textContent = x.title || ''; box.querySelector('.pov-sub').textContent = x.sub || ''; box.querySelector('.pov-bar i').style.width = Math.round(f * 100) + '%'; box.querySelector('.pov-left').textContent = T('{n} km left').replace('{n}', ((total - want) / 1000).toFixed(1)) + ' · ' + T('{n} min').replace('{n}', Math.max(1, Math.round((total - want) / 1000 / 20 * 60))); }
      if (f < 1) requestAnimationFrame(step); else { setTimeout(() => { close(); done(); }, 700); } };
    requestAnimationFrame(step); });
}
