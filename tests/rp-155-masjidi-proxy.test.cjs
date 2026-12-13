#!/usr/bin/env node
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const worker = fs.readFileSync(path.join(root, 'cloudflare/src/index.ts'), 'utf8');
const config = fs.readFileSync(path.join(root, 'cloudflare/wrangler.toml'), 'utf8');
const readme = fs.readFileSync(path.join(root, 'cloudflare/README.md'), 'utf8');

assert.match(worker, /MASJIDI_API_KEY\?: string/);
assert.match(worker, /apikey:\s*env\.MASJIDI_API_KEY/);
assert.match(worker, /https:\/\/api\.masjidiapp\.cc\/v2/);
assert.match(worker, /\/api\/masjids/);
assert.match(worker, /salahandiqamatimes\/day/);
assert.match(worker, /MASJIDI_NOT_CONFIGURED/);
assert.match(worker, /MASJIDI_MAX_RESPONSE_BYTES/);
assert.match(worker, /AbortSignal\.timeout\(8_000\)/);
assert.doesNotMatch(worker, /123-test-key/);
assert.doesNotMatch(config, /MASJIDI_API_KEY\s*=/);
assert.match(readme, /wrangler secret put MASJIDI_API_KEY/);
assert.match(readme, /\/api\/masjids/);
console.log('RP-155 Masjidi proxy source/security contract: 14 assertions passed');
