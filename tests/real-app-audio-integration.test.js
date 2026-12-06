'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('real app audio integration uses the production Quran interface and actual EveryAyah media URLs', () => {
  const script = fs.readFileSync(path.join(__dirname, 'browser', 'real-app-audio-integration.playwright.cjs'), 'utf8');
  assert.match(script, /button\[data-tab="habits"\]/);
  assert.match(script, /#quran-reciter-select/);
  assert.match(script, /\.play-ayah-btn/);
  assert.match(script, /window\.__quranAudio/);
  assert.match(script, /#quran-pause-btn/);
  assert.match(script, /#quran-stop-btn/);
  assert.match(script, /#quranFloatingCtrl/);
  assert.match(script, /everyayah\.com\/data\//);
  assert.doesNotMatch(script, /HTMLMediaElement\.prototype/);
  assert.doesNotMatch(script, /page\.route\([^\n]*everyayah\.com[^\n]*fulfill/);
});

test('real app audio integration covers both protected custom reciters', () => {
  const script = fs.readFileSync(path.join(__dirname, 'browser', 'real-app-audio-integration.playwright.cjs'), 'utf8');
  assert.match(script, /everyayah\.saad-al-ghamdi/);
  assert.match(script, /everyayah\.yasir-al-dawsari/);
  assert.match(script, /Ghamadi_40kbps/);
  assert.match(script, /Yasser_Ad-Dussary_128kbps/);
});

test('real app integration verifies sequential full-Surah playback for Al-Fatihah and Al-Bayyinah without media mocks', () => {
  const script = fs.readFileSync(path.join(__dirname, 'browser', 'real-app-audio-integration.playwright.cjs'), 'utf8');
  assert.match(script, /verifyFullSurahContinuity/);
  assert.match(script, /window\\.__quranFullSurah\\.ended\\.push/);
  assert.match(script, /expectedAyahs/);
  assert.match(script, /result\\.ended\\.length !== expectedAyahs/);
  assert.match(script, /Al-Bayyinah/);
  assert.match(script, /quran-surah-num/);
  assert.match(script, /surahNumber/);
  assert.match(script, /everyayah\\.com/);
  assert.match(script, /timeout: 240000/);
});
