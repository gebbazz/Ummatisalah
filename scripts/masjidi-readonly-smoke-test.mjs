#!/usr/bin/env node
// RP-169B Masjidi read-only smoke test. Node 18+. GET requests only.
// Supply the shared public demo key through MASJIDI_TEST_API_KEY; never pass it as an argument.
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const BASE = 'https://api.masjidiapp.cc/v2';
const KEY = process.env.MASJIDI_TEST_API_KEY;
const args = {};
for (let i = 2; i < process.argv.length; i++) {
  if (!process.argv[i].startsWith('--')) continue;
  const k = process.argv[i].slice(2);
  const v = process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[++i] : 'true';
  args[k] = v;
}
if (!KEY) {
  console.error('Set MASJIDI_TEST_API_KEY in the environment. The key is never printed.');
  process.exit(2);
}
if (!args['search-key'] && !(args.lat && args.long)) throw new Error('Supply --search-key or both --lat and --long.');
if (!!args.lat !== !!args.long) throw new Error('--lat and --long must be supplied together.');
if (args['masjid-id'] && (!/^\\d+$/.test(args['masjid-id']) || !/^\\d{4}-\\d{2}-\\d{2}$/.test(args.date || ''))) {
  throw new Error('--masjid-id requires a numeric ID and --date YYYY-MM-DD.');
}
const out = resolve(args.out || './artifacts/masjidi-rp169b');
await mkdir(out, { recursive: true });
const results = [];
async function get(label, path) {
  const url = new URL(BASE + path);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(url, { method: 'GET', headers: { apikey: KEY, accept: 'application/json' }, signal: controller.signal });
    const raw = await response.text();
    let payload;
    try { payload = JSON.parse(raw); } catch { payload = { non_json_response: raw.slice(0, 4000) }; }
    const record = { label, method: 'GET', path: url.pathname + url.search, status: response.status, ok: response.ok,
      content_type: response.headers.get('content-type'), bytes: Buffer.byteLength(raw), top_level_keys:
      payload && typeof payload === 'object' && !Array.isArray(payload) ? Object.keys(payload) : null, payload };
    const filename = label.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.json';
    await writeFile(resolve(out, filename), JSON.stringify(record, null, 2));
    results.push({ label, status: response.status, ok: response.ok, bytes: record.bytes, top_level_keys: record.top_level_keys });
    console.log(label + ': HTTP ' + response.status + ', ' + record.bytes + ' bytes');
    return response.ok;
  } catch (e) {
    await writeFile(resolve(out, label + '.json'), JSON.stringify({ label, method: 'GET', error: String(e) }, null, 2));
    results.push({ label, error: String(e) });
    console.error(label + ': ' + String(e));
    return false;
  } finally { clearTimeout(timer); }
}
const q = new URLSearchParams();
if (args['search-key']) q.set('searchKey', args['search-key']);
if (args.lat) { q.set('lat', args.lat); q.set('long', args.long); if (args.dist) q.set('dist', args.dist); }
await get('directory-search', '/masjids?' + q.toString());
if (args['masjid-id']) {
  const id = args['masjid-id'];
  await get('masjid-profile', '/masjids/' + id);
  await get('masjid-settings', '/masjids/' + id + '/masjidsettings');
  await get('salah-settings', '/masjids/' + id + '/salahsettings');
  await get('iqamah-config', '/masjids/' + id + '/iqamaconfig');
  await get('iqamah-config-simple', '/masjids/' + id + '/iqamaconfig/simple');
  await get('daily-salah-iqamah', '/masjids/' + id + '/salahandiqamatimes/day/' + args.date);
}
await writeFile(resolve(out, 'summary.json'), JSON.stringify({ generated_at: new Date().toISOString(),
  api: BASE, authentication: 'apikey header; value redacted', requests_are_get_only: true, results }, null, 2));
console.log('Saved captures to ' + out + '. Review for contact/personal data before sharing or committing.');
if (results.some(x => x.ok === false || x.error)) process.exitCode = 1;
