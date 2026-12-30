/* Every word a passenger or driver sees must have a Kannada version. */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const pub = path.join(__dirname, '../public/'), read = f => fs.readFileSync(pub + f, 'utf8'), core = require('../public/core.js');
const KN = new Function(read('kannada.js') + ';return KN')();
const want = new Set(Object.values(core.CATS).map(c => c.en).concat(Object.values(core.DOCS)));
for (const f of ['passenger.js', 'driver.js', 'ui.js', 'main.js', 'features.js', 'call.js', 'hire.js', 'device.js']) for (const m of read(f).matchAll(/\bT\('((?:[^'\\]|\\.)*)'\)/g)) want.add(m[1]);
for (const m of read('driver.js').matchAll(/\b(?:f|date)\('\w+', '([^']+)'(?:, '[^']*', '([^']+)')?/g)) { want.add(m[1]); if (m[2]) want.add(m[2]); }
for (const m of read('ui.js').match(/const STAT = [\s\S]*?\};/)[0].matchAll(/\['\w*', '([^']+)'\]/g)) want.add(m[1]);
for (const m of read('passenger.js').match(/const BIG = .*/)[0].matchAll(/'([^']{9,})'/g)) want.add(m[1]);
for (const m of read('passenger.js').match(/const DEMO_ROLES = .*/)[0].matchAll(/\['\w+', '(\w+)'/g)) want.add(m[1]);
['You', 'Your auto', 'Your papers', 'CNG', 'LPG', 'Petrol', 'Electric', 'Overcharging', 'Unauthorised operation', 'Permit condition broken', 'Refusal of service', 'Misconduct', 'Unsafe driving', 'Papers missing or expired', 'Suspended', 'Warning', 'Book', 'Drive', 'Account'].forEach(x => want.add(x));
const coreText = read('core.js'); for (const m of coreText.matchAll(/(?:need\([^;]*?, |new Err\()'([A-Z][^']+\.)'/g)) want.add(m[1]);
/* Messages that only officers, admins or a tampered request can get stay in English. */
['Rider not found.', 'Check the scheduled auto prices.', 'Choose an action.', 'Enter the fine amount.', 'Complaint not found.', 'Driver not found.', 'Unknown report.', 'Unknown role.', 'Only in demo mode.', 'Application not found.', 'This was already decided.', 'Write the reason so the driver can fix it.', 'Tick every check before approving.', 'That mobile number is now used by another account.', 'This complaint is closed.', 'No driver is linked to this complaint.', 'This driver is not active.', 'This driver is not suspended.', 'Enter the permit expiry date.', 'Choose the permit area.', 'Enter the auto number.', 'Check the night times.', 'Check the helpline number.', 'Check the longest trip.', 'User not found.', 'You cannot turn off your own account.', 'Unknown request.'].forEach(x => want.delete(x));
test('Kannada is complete for passengers and drivers', () => { const no = [...want].filter(x => !KN[x]); assert.deepEqual(no, []); });
