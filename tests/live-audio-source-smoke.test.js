'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { hasMp3Signature } = require('./live-audio-source-smoke.cjs');

test('live audio smoke parser accepts an ID3-tagged MP3 prefix', () => {
  const bytes = Buffer.from([0x49, 0x44, 0x33, 0x04, 0x00, 0x00, 0x00]);
  assert.equal(hasMp3Signature(bytes), true);
});

test('live audio smoke parser accepts an MPEG audio frame sync', () => {
  const bytes = Buffer.from([0x00, 0x11, 0xff, 0xfb, 0x90, 0x64]);
  assert.equal(hasMp3Signature(bytes), true);
});

test('live audio smoke parser rejects HTML error pages and arbitrary bytes', () => {
  assert.equal(hasMp3Signature(Buffer.from('<html>Forbidden</html>')), false);
  assert.equal(hasMp3Signature(Buffer.from([0x01, 0x02, 0x03, 0x04])), false);
});
