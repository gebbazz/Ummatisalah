'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  RECITERS,
  AYAH_SAMPLES,
  SOURCES,
  hasMp3Signature
} = require('./live-audio-source-smoke.cjs');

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

test('live audio source matrix covers four representative Ayahs for both configured reciters', () => {
  assert.deepEqual(RECITERS.map(item => item.name), ['Saad al-Ghamdi', 'Yasir al-Dawsari']);
  assert.deepEqual(AYAH_SAMPLES.map(item => item.file), [
    '001001.mp3', '002255.mp3', '112001.mp3', '114006.mp3'
  ]);
  assert.equal(SOURCES.length, 8);
  for (const reciter of RECITERS) {
    const samples = SOURCES.filter(source => source.reciter === reciter.name);
    assert.equal(samples.length, 4, reciter.name + ' has all four sample Ayahs');
    assert.equal(new Set(samples.map(source => source.ayah)).size, 4);
    for (const source of samples) {
      assert.match(source.url, /^https:\/\/everyayah\.com\/data\//);
      assert.match(source.url, new RegExp('/' + reciter.folder + '/'));
      assert.match(source.url, /\/(001001|002255|112001|114006)\.mp3$/);
    }
  }
});
