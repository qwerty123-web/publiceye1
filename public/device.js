/* The phone's own database: real SQLite (sql.js), kept in this browser. It holds only the signed-in passenger's or
   driver's own things, so the app still opens without internet, and it sends waiting things when the internet is back.
   The server's SQLite database stays the main one. Police and admin data is never saved on a device. */
'use strict';
const DEV = { db: null, key: null, ver: null, SQL: null, late: new Map(), t: 0, sending: null, waiting: 0, off: false };
const DEV_READ = new Set(['boot', 'trips', 'trip', 'hires', 'hire', 'hireWork', 'driver', 'driverTrips', 'notes', 'contacts', 'favs', 'myFavourite', 'myComplaints', 'leaders']);
const DEV_SEND = { rate: 'Rating', favourite: 'Favourite', saveRide: 'Favourite', unsaveRide: 'Favourite', setContacts: 'Emergency contacts', complain: 'Complaint', driverIssue: 'Complaint' };
const devOn = () => MODE === 'server' && !!self.indexedDB && !!self.WebAssembly;
const idb = (mode, fn) => new Promise((ok, no) => { const o = indexedDB.open('pe-device', 1); o.onupgradeneeded = () => o.result.createObjectStore('db'); o.onerror = () => no(o.error); o.onsuccess = () => { const c = o.result, t = c.transaction('db', mode), r = fn(t.objectStore('db')); t.oncomplete = () => { c.close(); ok(r && r.result); }; t.onerror = t.onabort = () => { c.close(); no(t.error); }; }; });
const lockDev = fn => navigator.locks ? navigator.locks.request('pe-device', fn) : fn();
let sqlLib; const loadSql = () => sqlLib = sqlLib || new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'vendor/sql-wasm.js'; s.onload = () => initSqlJs({ locateFile: f => 'vendor/' + f }).then(ok, no); s.onerror = () => no(new Error('sqlite')); document.head.append(s); }).catch(e => { sqlLib = null; throw e; });
const DEV_TABLES = 'CREATE TABLE IF NOT EXISTS saved(name TEXT, args TEXT, data TEXT, at INTEGER, PRIMARY KEY(name,args)); CREATE TABLE IF NOT EXISTS outbox(op TEXT PRIMARY KEY, name TEXT, args TEXT, at INTEGER)';
/* Always work on the newest copy: another tab of the same person may have changed it. */
async function devFresh() { const rec = await idb('readonly', s => s.get(DEV.key)); if (DEV.db && rec && rec.ver === DEV.ver) return; if (DEV.db) DEV.db.close(); DEV.db = new DEV.SQL.Database(rec ? new Uint8Array(rec.bytes) : undefined); DEV.db.run(DEV_TABLES); DEV.ver = rec ? rec.ver : null; }
const devAll = (q, p) => { const s = DEV.db.prepare(q), out = []; try { s.bind(p || []); while (s.step()) out.push(s.getAsObject()); } finally { s.free(); } return out; };
const devWrite = fn => lockDev(async () => { const key = DEV.key; if (!key) return; await devFresh(); if (DEV.key !== key) return; const r = fn(DEV.db); DEV.waiting = devAll('SELECT count(*) n FROM outbox')[0].n; const ver = Math.random().toString(36).slice(2), bytes = DEV.db.export(); await idb('readwrite', s => s.put({ ver, bytes, at: Date.now() }, key)); DEV.ver = ver; return r; });
async function devOpen(key) { if (DEV.key === key && DEV.db) return true; DEV.SQL = DEV.SQL || await loadSql(); if (DEV.key !== key) { DEV.key = key; if (DEV.db) DEV.db.close(); DEV.db = null; DEV.late.clear(); } await lockDev(devFresh); DEV.waiting = devAll('SELECT count(*) n FROM outbox')[0].n; keepTab('dev', key); keep('dev', key); return true; }
const devKey = me => me && (me.role === 'passenger' || me.role === 'driver') ? me.id + '-' + me.phone : null;
/* Answers are collected and written together, at most every two seconds. */
const devSave = (name, args, data) => { DEV.late.set(name + '\n' + args, { name, args, data: JSON.stringify(data), at: Date.now() }); if (!DEV.t) DEV.t = setTimeout(() => { DEV.t = 0; devFlush().catch(() => { }); }, 2000); };
const devFlush = () => { if (!DEV.late.size || !DEV.db) return Promise.resolve(); const l = [...DEV.late.values()]; DEV.late.clear(); return devWrite(db => { for (const x of l) db.run('INSERT OR REPLACE INTO saved VALUES (?,?,?,?)', [x.name, x.args, x.data, x.at]); db.run('DELETE FROM saved WHERE at < ?', [Date.now() - 30 * 864e5]); db.run('DELETE FROM saved WHERE rowid IN (SELECT rowid FROM saved ORDER BY at DESC LIMIT -1 OFFSET 300)'); }); };
const devRead = (name, args) => { const late = DEV.late.get(name + '\n' + args); if (late) return JSON.parse(late.data); const r = DEV.db && devAll('SELECT data FROM saved WHERE name=? AND args=?', [name, args])[0]; return r ? JSON.parse(r.data) : undefined; };
const devForget = async key => { key = key || DEV.key; if (!key) return; clearTimeout(DEV.t); DEV.t = 0; await lockDev(async () => { if (DEV.key === key) { DEV.key = null; DEV.late.clear(); DEV.waiting = 0; if (DEV.db) DEV.db.close(); DEV.db = null; } await idb('readwrite', s => s.delete(key)); }); if (keep('dev') === key) keep('dev', null); keepTab('dev', null); };
/* Send what is waiting, oldest first. The same number goes with each try, so the server does it once only. */
function devSend() {
  if (DEV.sending || !DEV.db || !DEV.waiting || !token()) return DEV.sending || Promise.resolve();
  return DEV.sending = (async () => { let sent = 0; const key = DEV.key; for (;;) { const x = DEV.key === key && DEV.db && devAll('SELECT * FROM outbox ORDER BY at, op LIMIT 1')[0]; if (!x) break;
    try { await netApi(x.name, JSON.parse(x.args), x.op); sent++; } catch (e) { if (e.net || e.code === 401 || e.code === 429 || e.code >= 500) break; toast(T('One saved item could not be sent') + ': ' + e.message, true); }
    if (DEV.key !== key) break; await devWrite(db => { db.run('DELETE FROM outbox WHERE op=?', [x.op]); }); }
    if (sent) { toast(T('Sent what was waiting on this phone.')); onChange(); } })().catch(() => { }).finally(() => { DEV.sending = null; });
}
const netApi = api;
if (devOn()) {
  api = async (name, a, op) => {
    const args = JSON.stringify(a || {}), reads = DEV_READ.has(name), tok = token();
    try { const out = await netApi(name, a, op); DEV.off = false;
      if (tok && tok === token()) { if (name === 'boot') { const k = devKey(out.me); if (k && k !== DEV.key) devOpen(k).then(() => { devSave(name, args, out); devSend(); }).catch(() => { }); else if (k) { devSave(name, args, out); if (DEV.waiting) devSend(); } } else if (reads && DEV.key && B && devKey(B.me) === DEV.key) devSave(name, args, out); }
      return out;
    } catch (e) {
      if (!e.net || !tok) throw e; const k = DEV.key || keepTab('dev') || (keep('token') === tok && keep('dev')); if (!k) throw e;
      try { await devOpen(k); } catch { throw e; }
      if (reads) { const old = devRead(name, args); if (old !== undefined) { DEV.off = true; return old; } }
      if (Object.hasOwn(DEV_SEND, name)) { await devWrite(db => { db.run('INSERT INTO outbox VALUES (?,?,?,?)', [Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12), name, args, Date.now()]); }); const s = new Error('Saved on this phone. It will be sent when the internet is back.'); s.saved = true; throw s; }
      throw e;
    }
  };
  addEventListener('online', () => devSend()); setInterval(() => { if (DEV.waiting && navigator.onLine) devSend(); }, 15000);
  addEventListener('visibilitychange', () => { if (document.hidden) devFlush().catch(() => { }); });
}
VIEWS.device = { title: 'Saved on this phone', narrow: true, load: async () => { if (!devOn()) return { none: true }; try { if (!DEV.db) await devOpen(devKey(B.me)); await devFlush(); await lockDev(devFresh); } catch { return { none: true }; } return { rows: devAll('SELECT count(*) n, max(at) at FROM saved')[0], out: devAll('SELECT name, at FROM outbox ORDER BY at') }; },
  html: d => h`<div class="page narrow"><h1>${T('Saved on this phone')}</h1>${d.none ? h`<p class="empty">${T('This browser cannot keep a database.')}</p>` : h`<p class="mute">${T('Your own rides and details, in a SQLite database on this phone. The app can open them without internet. Nobody else’s data is kept here.')}</p>
  <div class="card"><dl class="kv"><dt>${T('Saved pages')}</dt><dd class="num">${d.rows.n}</dd><dt>${T('Last synced')}</dt><dd>${d.rows.at ? when(d.rows.at) : '–'}</dd><dt>${T('Waiting to be sent')}</dt><dd class="num">${d.out.length}</dd></dl>${d.out.length ? h`<div class="list">${d.out.map(x => h`<div class="item">${ic('clock')}<span class="grow"><b>${T(DEV_SEND[x.name])}</b><br><span class="mute small">${when(x.at)}</span></span></div>`)}</div><button class="btn" data-do="devSendNow">${T('Send now')}</button>` : ''}</div>
  <button class="btn line" data-do="devFile">${ic('get')}${T('Download my database')}</button><button class="btn bad line" data-do="devClear" data-sure="${T('Delete the copy on this phone?')}">${T('Delete from this phone')}</button><p class="hint">${T('Logging out also deletes this copy. Your account on the server stays.')}</p>`}</div>` };
DO.devSendNow = async () => { await devSend(); if (DEV.waiting) throw new Error(T('No connection. Check your internet and try again.')); show(true); };
DO.devFile = async () => { await devFlush(); const u = URL.createObjectURL(new Blob([DEV.db.export()], { type: 'application/vnd.sqlite3' })), a = document.createElement('a'); a.href = u; a.download = 'public-eye-my-phone.sqlite'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); };
DO.devClear = async () => { await devForget(); toast(T('Deleted from this phone.')); show(true); };
const deviceLink = () => devOn() ? h`<a class="item" href="#device">${ic('lock')}<b class="grow">${T('Saved on this phone')}</b>${DEV.waiting ? h`<span class="tag yellow">${DEV.waiting}</span>` : ''}${ic('fwd')}</a>` : '';

/* ---------- police access code: asked once on a public address, then remembered on that device ---------- */
let askingStaff = null;
const askStaff = msg => askingStaff = askingStaff || new Promise(ok => { const d = document.createElement('dialog'); d.className = 'staff-ask'; d.innerHTML = h`<form class="stack"><h2>${T('Police access code')}</h2><p class="mute">${T('Riders’ and drivers’ details are only for police. Ask the project team for the code.')}</p><label class="f">${T('Access code')}<input type="password" name="code" autocomplete="off" required></label><p class="err">${/^Wrong/.test(msg) ? T(msg) : ''}</p><div class="row"><button type="button" class="btn line grow">${T('Cancel')}</button><button class="btn grow">${T('Continue')}</button></div></form>`.__h; document.body.append(d);
  const done = v => { d.remove(); askingStaff = null; ok(v); }; d.addEventListener('cancel', e => { e.preventDefault(); done(null); }); d.querySelector('button[type=button]').onclick = () => done(null); d.querySelector('form').addEventListener('submit', e => { e.preventDefault(); e.stopPropagation(); done(d.querySelector('input').value.trim()); }); d.showModal(); });

/* ---------- get the app ---------- */
VIEWS['get-app'] = { title: 'Get the app', narrow: true, load: async () => ({}), html: () => { const own = matchMedia('(display-mode: standalone)').matches || navigator.standalone; return h`<div class="page narrow"><h1>${T('Get the app')}</h1>${own ? h`<p class="band">${T('You are already using the installed app.')}</p>` : h`<p class="mute">${T('Put Public Eye on your phone like any other app. It is free and needs no app store.')}</p>${askInstall ? h`<button class="btn go wide" data-do="install">${ic('get')}${T('Install the app on this phone')}</button>` : ''}
  <section class="card"><h3>${T('Android phone')}</h3><ol><li>${T('Open this page in Chrome.')}</li><li>${T('Tap the three dots at the top right.')}</li><li>${T('Tap Add to Home screen, then Install.')}</li></ol></section><section class="card"><h3>${T('iPhone')}</h3><ol><li>${T('Open this page in Safari.')}</li><li>${T('Tap the Share button.')}</li><li>${T('Tap Add to Home Screen, then Add.')}</li></ol></section>`}<a class="btn line" href="#login">${T('Back')}</a></div>`; } };
