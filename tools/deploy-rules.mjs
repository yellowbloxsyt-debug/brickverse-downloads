// Uploads database.rules.json to the Realtime Database. Usage (Cloud Shell): node tools/deploy-rules.mjs
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
const DB = 'https://brickverse-d9c65-default-rtdb.firebaseio.com';
const rules = readFileSync('database.rules.json', 'utf8');
JSON.parse(rules);
const token = execSync('gcloud auth print-access-token').toString().trim();
const r = await fetch(DB + '/.settings/rules.json', { method: 'PUT', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: rules });
const t = await r.text();
if (!r.ok) { console.error('RULES FAILED', r.status, t); process.exit(1); }
console.log('RULES DEPLOYED', t);
