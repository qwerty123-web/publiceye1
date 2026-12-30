/* Shell: header, menu, page switching, forms and buttons. */
'use strict';
const $ = s => document.querySelector(s), mainEl = $('#main');
function navFor(all) {
  const r = B.me ? B.me.role : '';
  if (r === 'officer' || r === 'admin') { const l = [['police', 'Dashboard', 'chart'], ['police-search', 'Search', 'search'], ['police-issues', 'Complaints', 'alert'], ['police-inspect', 'Inspect', 'scan', 1], ['police-apps', 'Approvals', 'shield'], ['police-counter', 'Issue e-ticket', 'paper'], ['police-rides', 'Rides', 'rides'], ['police-hires', 'Scheduled autos', 'clock'], ['police-riders', 'Riders', 'users'], ['police-drivers', 'Drivers and autos', 'list'], ['police-permits', 'Permits and papers', 'paper'], ['police-scores', 'Driver scorecard', 'speed'], ['police-hotspots', 'Hotspots', 'stand'], ['police-stickers', 'QR stickers', 'scan'], ['police-reports', 'Reports', 'chart'], ['police-mine', 'My actions', 'user'], ...(r === 'admin' ? [['admin-fares', 'Fares', 'money'], ['admin-users', 'Accounts', 'user'], ['admin-audit', 'Audit trail', 'list'], ['admin-backup', 'Backup', 'get']] : [])]; return all || desk() ? l : [['police', 'Home', 'chart'], ['police-issues', 'Complaints', 'alert'], ['police-inspect', 'Inspect', 'scan', 1], ['police-apps', 'Approvals', 'shield'], ['more', 'More', 'more']]; }
  if (r === 'driver') return [['drive', T('Rides now'), 'home'], ['drive-qr', T('My QR'), 'scan', 1], ['drive-rides', T('My rides'), 'rides'], ['drive-board', T('Ranking'), 'trophy'], ['drive-account', T('Papers'), 'paper']];
  return [['home', T('Book'), 'home'], ['stands', T('Stands'), 'stand'], ['scan', T('Scan'), 'scan', 1], ['rides', T('My rides'), 'rides'], ['report', T('Report'), 'alert']];
}
const desk = () => matchMedia('(min-width:940px)').matches;
function chrome(name) {
  const r = B.me && B.me.role, pol = r === 'officer' || r === 'admin'; document.body.className = 'desk'; document.documentElement.lang = lang;
  $('#demo').innerHTML = '';
  $('#foot').textContent = '';
  $('#top').innerHTML = h`<div class="in"><a class="brand" href="#${r ? start(r) : 'home'}" aria-label="Public Eye"><span class="mark" aria-hidden="true">${LOGO}</span><span>Public Eye<small>${T('Shivamogga autos')}</small></span></a>${r === 'driver' && B.driverStatus === 'active' ? h`<button type="button" class="hdr-duty ${B.driverOnline ? 'on' : ''}" role="switch" aria-checked="${String(!!B.driverOnline)}" data-do="online" data-arg="${B.driverOnline ? '' : '1'}"><span class="hd-dot" aria-hidden="true"></span>${B.driverOnline ? T('Online') : T('Offline')}<span class="tgl" aria-hidden="true"></span></button>` : ''}${pol ? '' : h`<button data-do="lang" lang="en" aria-label="${lang === 'kn' ? 'Lang: switch to English' : 'Lang: switch to Kannada'}">Lang</button>`}${!r || r === 'passenger' ? h`<a class="b" href="#favs" aria-label="${T('Favourites')}">${ic('heart')}</a>` : ''}${B.me ? h`${r === 'passenger' ? '' : h`<a class="b" href="#alerts" aria-label="${T('Notifications')}">${ic('bell')}${B.unread ? h`<span class="dot">${B.unread > 9 ? '9+' : B.unread}</span>` : ''}</a>`}<a class="b" href="#${r === 'driver' ? 'drive-account' : 'account'}" aria-label="${T('My account')}">${ic('user')}${r === 'passenger' && B.unread ? h`<span class="dot">${B.unread > 9 ? '9+' : B.unread}</span>` : ''}</a>` : h`<a class="b" href="#login">${T('Log in')}</a>`}</div>`.__h;
  const cur = name === 'police-issue' ? 'police-issues' : name === 'police-ride' ? 'police-rides' : name === 'police-app' ? 'police-apps' : ['police-driver', 'police-sticker'].includes(name) ? 'police-drivers' : name === 'police-rider' ? 'police-riders' : ['trip'].includes(name) ? 'rides' : ['v', 'n'].includes(name) ? 'scan' : ['complaints', 'refused'].includes(name) ? 'report' : name === 'police-impact' ? 'police-reports' : name;
  $('#nav').innerHTML = h`${navFor().map(([k, n, i, big]) => h`<a href="#${k}" class="${big ? 'big' : ''}" ${k === cur ? raw('aria-current="page"') : ''}><i>${ic(i)}</i>${n}</a>`)}`.__h;
}
const parse = () => { const x = decodeURIComponent(location.hash.slice(1)) || ''; if (!x) return [B && B.me ? start(B.me.role) : 'home']; const p = x.split('-'); for (let i = p.length; i; i--) { const n = p.slice(0, i).join('-'); if (Object.hasOwn(VIEWS, n)) return [n, p.slice(i).join('-')]; } return ['home']; };
const editing = () => { const a = document.activeElement; return a && mainEl.contains(a) && /INPUT|TEXTAREA|SELECT/.test(a.tagName); };
/* A half-filled form is never thrown away by a live update. */
const typed = () => [...mainEl.querySelectorAll('input:not([type=file]),textarea')].some(e => /radio|checkbox/.test(e.type) ? e.checked !== e.defaultChecked : e.value !== e.defaultValue);
let turn = 0, shown = '', lastHtml = '';
/* A thin moving line under the header when a page takes longer than a moment. */
let loadT; const loading = on => { clearTimeout(loadT); if (on) loadT = setTimeout(() => document.body.classList.add('loading'), 250); else document.body.classList.remove('loading'); };
async function show(force) {
  const me = ++turn; let name, arg, html, data, v; if (force) loading(true);
  try {
    B = await api('boot'); if (me !== turn) return; gpsTick(); callTick(); [name, arg] = parse(); v = VIEWS[name]; const r = B.me && B.me.role, pol = r === 'officer' || r === 'admin';
    if (!B.me && !['login', 'join', 'driver-join', 'officer-join', 'forgot', 'v', 'n', 'scan', 'share', 'safety', 'demo-guide', 'tk', 'refused', 'terms', 'privacy', 'call', 'leaders', 'get-app'].includes(name)) { [name, arg] = ['login']; v = VIEWS.login; }
    if (/^(police|admin|more)/.test(name) && !pol || name === 'drive' && r !== 'driver' || /^drive-(qr|rides|account|issue|board|work)/.test(name) && r !== 'driver' || ['account', 'alerts'].includes(name) && !r || name === 'device' && !['passenger', 'driver'].includes(r) || ['contacts', 'hire'].includes(name) && r !== 'passenger') { [name, arg] = ['login']; v = VIEWS.login; }
    if (/^admin/.test(name) && r !== 'admin') { name = 'police'; v = VIEWS.police; } if (name === 'leaders' && r === 'driver') { name = 'drive-board'; v = VIEWS[name]; } if (name === 'home' && r === 'driver') { name = 'drive'; v = VIEWS.drive; } if (pol && ['home', 'report', 'complaints', 'rides', 'stands', 'trip', 'join', 'driver-join', 'favs', 'refused', 'call'].includes(name)) { name = 'police'; v = VIEWS.police; }
    const key = name + '-' + (arg || '') + lang; if (!force && key === shown && (!v.live || editing() || typed())) { chrome(name); loading(false); return; }
    data = await v.load(arg); if (me !== turn) return; html = v.html(data, arg).__h; chrome(name);
    const same = key === shown; if (same && html === lastHtml && !force) { v.after && v.live && v.after(data); loading(false); return; }
    if (!same) camStop(); const y = scrollY, oldMap = same && v.keepMap && mainEl.querySelector('#map'); mainEl.innerHTML = html; if (oldMap && oldMap._peMap) { const n = mainEl.querySelector('#map'); if (n) n.replaceWith(oldMap); } lastHtml = html; shown = key; document.title = T(v.title) + ' · Public Eye'; if (same) scrollTo(0, y); else { scrollTo(0, 0); mainEl.focus({ preventScroll: true }); }
    v.after && v.after(data); for (const i of mainEl.querySelectorAll('img[data-file]')) api('file', { id: i.dataset.file }).then(f => { i.src = f.data; }).catch(() => { i.alt = 'Could not open this file'; });
    loading(false);
  } catch (e) { if (me !== turn) return; loading(false); if (B) chrome(name || ''); shown = ''; if (e.code === 401 && B) { toast(T('Log in first.'), true); return go('login'); } console.error(e); mainEl.innerHTML = h`<div class="page narrow"><div class="empty"><h1>${T(e.message)}</h1><button class="btn" data-do="again">${T('Try again')}</button><a href="#home">${T('Go to the start')}</a></div></div>`.__h; }
}
DO.again = () => show(true); DO.lang = () => { lang = lang === 'kn' ? 'en' : 'kn'; keep('lang', lang); show(true); };

/* Confirm by pressing the same button a second time. No pop-up boxes. */
const sure = el => { if (!el.dataset.sure || el.dataset.ready) return true; el.dataset.ready = '1'; const old = el.innerHTML; el.textContent = el.dataset.sure + ' ' + T('Tap again'); setTimeout(() => { if (el.isConnected) { delete el.dataset.ready; el.innerHTML = old; } }, 4500); return false; };
const act = async (el, fn) => { const err = el.closest('form') && el.closest('form').querySelector('.err'); if (err) err.textContent = ''; if (el.dataset.busy) return; el.dataset.busy = 1; try { await fn(); if (MODE === 'browser' || !el.closest('form')) onChange(); } catch (e) { const m = T(e.message); if (e.saved) { photos = {}; toast(m); if (el.closest('form') || el.tagName === 'FORM') { el.tagName === 'FORM' && el.reset(); go('device'); } } else if (err) { err.textContent = m; err.scrollIntoView({ block: 'center' }); } else toast(m, true); if (e.code === 401) show(true); } finally { delete el.dataset.busy; } };
document.addEventListener('click', e => { const b = e.target.closest('button[data-do],a[data-do]'); if (b) { e.preventDefault(); if (sure(b)) act(b, () => DO[b.dataset.do](b.dataset.arg || '')); return; } const s = e.target.closest('form button[data-sure]'); if (s && s.closest('form').checkValidity() && !sure(s)) e.preventDefault(); });
document.addEventListener('submit', e => { e.preventDefault(); const f = e.target, v = Object.fromEntries(new FormData(f, e.submitter)); if (DO[f.dataset.do]) act(f, async () => { await DO[f.dataset.do](v, f.dataset.arg || '', f); if (f.isConnected) f.reset(); if (editing()) document.activeElement.blur(); }); });
document.addEventListener('change', async e => {
  const el = e.target; if (el.dataset.photo && el.files[0]) { try { photos[el.dataset.photo] = (await shrink(el.files[0])).url; const l = el.closest('.photo'); l.classList.add('ok'); l.querySelector('img,svg').outerHTML = h`<img src="${photos[el.dataset.photo]}" alt="">`.__h; l.querySelector('.hint').textContent = T('Tap to change'); } catch (x) { toast(x.message, true); } return; }
  const k = el.dataset.set; if (!k || k === 'from' && el.value === 'gps') return; if (k === 'stand') { const d = await api('driver'); await act(el, () => api('online', { on: d.online, stand: el.value })); el.blur(); toast(T('Saved.')); } else if (k === 'doc') { S.doc = el.value; show(true); } else { const ph = $('#phone'); if (ph && ph.value) keep('phone', ph.value); S.home[k] = el.value; if (k !== 'pay') show(true); }
});
let soon; onChange = () => { clearTimeout(soon); soon = setTimeout(() => show(false), 60); };
addEventListener('hashchange', () => { photos = {}; show(true); });
const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => ({ home: S.home }));
if (hot && hot.ready) hot.ready(d => { if (d && d.home) S.home = d.home; show(true); }); else show(true);
