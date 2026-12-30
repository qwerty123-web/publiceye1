/* Who may see what: riders' data is for police only. And the police lock, backup and once-only sending on the real server. Run: node --test */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { spawn } = require('node:child_process'), { DatabaseSync } = require('node:sqlite');
const core = require('../public/core.js'), seed = require('../public/seed.js'), geo = require('../public/places.js'), src = fs.readFileSync(path.join(__dirname, '../public/core.js'), 'utf8');
const make = staffCode => core.createCore({ store: { load: () => ({}), put() {}, del() {}, begin() {}, commit() {}, rollback() {} }, geo, seed, demo: true, staffCode, hash: x => 'h' + x, verify: (p, h) => h === 'h' + p, digest: x => x });

test('every police and admin action refuses passengers, drivers and people who are not signed in', () => {
  const app = make(), names = [...src.matchAll(/^ {6}(\w+): \[(POL|ADM),/gm)].map(m => m[1]); assert.ok(names.length > 35 && names.includes('riders') && names.includes('rider') && names.includes('dbInfo'));
  for (const role of ['passenger', 'driver', null]) { const t = role && app.call('demoLogin', { role }).token; for (const n of names) assert.throws(() => app.call(n, {}, t), e => e.code === (role ? 403 : 401), n + ' for ' + role); }
  const off = app.call('demoLogin', { role: 'officer' }).token; for (const n of ['users', 'dbInfo', 'backupTake', 'backupRestore', 'reset']) assert.throws(() => app.call(n, {}, off), e => e.code === 403, n);
});
test('officers see riders with the number hidden; opening a record shows it and is written down once', () => {
  const app = make(), t = app.call('demoLogin', { role: 'officer' }).token, l = app.call('riders', {}, t); assert.ok(l.total >= 1); assert.ok(l.list.every(x => /^•+\d{4}$/.test(x.phone) && !x.pass));
  const a = l.list.find(x => x.name.startsWith('Ananya')), r = app.call('rider', { id: a.id.toLowerCase() }, t); assert.equal(r.phone, '5555500001'); assert.ok(!JSON.stringify(r).includes('hdemo')); app.call('rider', { id: a.id }, t);
  assert.equal([...app._db.audit.values()].filter(x => x.action === 'Rider record opened').length, 1); assert.throws(() => app.call('rider', { id: 'U00002' }, t), /not found/);
});
test('with an access code, police and admin sign-in needs it and shown codes cannot open real accounts', () => {
  const app = make('blue-lamp-77'); for (const role of ['officer', 'admin']) { assert.throws(() => app.call('demoLogin', { role }), e => e.code === 428); assert.throws(() => app.call('demoLogin', { role, code: 'x' }), /Wrong police/); assert.ok(app.call('demoLogin', { role, code: 'blue-lamp-77' }).token); }
  assert.throws(() => app.call('login', { phone: '5555500003', password: 'demo123' }), e => e.code === 428); assert.throws(() => app.call('login', { phone: '5555500003', password: 'no' }), e => e.code === 401); assert.ok(app.call('login', { phone: '5555500003', password: 'demo123', code: 'blue-lamp-77' }).token);
  const c = app.call('otpSend', { phone: '5555500003', purpose: 'login' }).demoCode; assert.throws(() => app.call('otpLogin', { phone: '5555500003', otp: c }), e => e.code === 428);
  assert.ok(app.call('demoLogin', { role: 'passenger' }).token); assert.ok(app.call('demoLogin', { role: 'driver' }).token);
  const s = app.call('otpSend', { phone: '9000000001', purpose: 'signup' }).demoCode; app.call('register', { name: 'Real Person', phone: '9000000001', password: 'secret12', otp: s });
  for (const purpose of ['login', 'reset']) assert.throws(() => app.call('otpSend', { phone: '9000000001', purpose }), /SMS/); assert.throws(() => app.call('otpSend', { phone: '5555500003', purpose: 'reset' }), /SMS/);
});
test('the server: locked police, backup and restore for the admin only, and a repeated send is done once', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pe-')), port = 20000 + process.pid % 20000, base = 'http://127.0.0.1:' + port + '/', kid = spawn(process.execPath, [path.join(__dirname, '../server.js')], { env: { ...process.env, PORT: port, DATA_DIR: dir, RENDER: 'true', STAFF_CODE: 'blue-lamp-77', DEMO: '1' }, stdio: 'ignore' });
  const call = async (n, a, tok, h) => { const r = await fetch(base + 'api/' + n, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: 'Bearer ' + tok } : {}), ...h }, body: JSON.stringify(a || {}) }); const j = await r.json(); return { code: r.status, ...j }; };
  try {
    for (let i = 0; i < 100; i++) { try { if ((await fetch(base + 'healthz')).ok) break; } catch { } await new Promise(r => setTimeout(r, 100)); }
    assert.equal((await call('demoLogin', { role: 'admin' })).code, 428);
    const ad = (await call('demoLogin', { role: 'admin', code: 'blue-lamp-77' })).ok.token, pa = (await call('demoLogin', { role: 'passenger' })).ok.token;
    for (const n of ['backup', 'restore']) for (const [t, c] of [[pa, 403], [null, 401]]) assert.equal((await call(n, {}, t)).code, c, n);
    const bytes = Buffer.from(await (await fetch(base + 'api/backup', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + ad }, body: '{}' })).arrayBuffer()), f = path.join(dir, 'got.db'); fs.writeFileSync(f, bytes);
    const db = new DatabaseSync(f); assert.equal(db.prepare('SELECT count(*) n FROM sessions').get().n, 0); assert.ok(db.prepare('SELECT count(*) n FROM users').get().n > 3); db.close();
    const op = { 'X-Op': 'same-number-1' }, one = await call('complain', { cat: 'behaviour', text: 'Rude', reg: 'KA14ZZ0101' }, pa, op); assert.equal(one.code, 200, one.error); assert.equal((await call('complain', { cat: 'behaviour', text: 'Rude', reg: 'KA14ZZ0101' }, pa, op)).ok.ref, one.ok.ref);
    const n0 = (await call('dbInfo', {}, ad)).ok; assert.equal(n0.temporary, false);
    const up = b => fetch(base + 'api/restore', { method: 'POST', headers: { 'Content-Type': 'application/octet-stream', Authorization: 'Bearer ' + ad }, body: b }).then(async r => ({ code: r.status, ...(await r.json()) }));
    assert.equal((await up(Buffer.from('not a database'.repeat(60)))).code, 400); assert.equal((await call('dbInfo', {}, ad)).ok.counts.complaints, n0.counts.complaints, 'a wrong file changes nothing');
    assert.equal((await up(bytes)).code, 200); assert.equal((await call('dbInfo', {}, ad)).code, 401, 'everyone signs in again');
    const ad2 = (await call('demoLogin', { role: 'admin', code: 'blue-lamp-77' })).ok.token, n1 = (await call('dbInfo', {}, ad2)).ok; assert.equal(n1.counts.complaints, n0.counts.complaints - 1); assert.ok(n1.backups.some(b => b.name.startsWith('before-restore'))); assert.ok((await call('audit', { q: 'Backup restored' }, ad2)).ok.length >= 1);
    for (let i = 0; i < 10; i++) await call('demoLogin', { role: 'admin', code: 'bad' }); assert.equal((await call('demoLogin', { role: 'admin', code: 'blue-lamp-77' })).code, 429);
    assert.equal(fs.readdirSync(dir).filter(x => x.startsWith('tmp-')).length, 0);
  } finally { kid.kill(); await new Promise(r => kid.once('exit', r)); fs.rmSync(dir, { recursive: true, force: true }); }
});
