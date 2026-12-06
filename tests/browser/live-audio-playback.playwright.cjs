'use strict';

const { chromium } = require('playwright');
const { SOURCES } = require('../live-audio-source-smoke.cjs');

const READY_TIMEOUT_MS = 20000;
const PLAY_TIMEOUT_MS = 10000;

async function playSample(page, source) {
  const result = await page.evaluate(async ({ url, readyTimeout, playTimeout }) => {
    const audio = new Audio();
    audio.preload = 'auto';
    audio.volume = 0.1;
    let readyTimer;
    let playTimer;

    const waitForCanPlay = new Promise((resolve, reject) => {
      readyTimer = setTimeout(() => reject(new Error('Timed out waiting for canplay')), readyTimeout);
      audio.addEventListener('canplay', () => {
        clearTimeout(readyTimer);
        resolve();
      }, { once: true });
      audio.addEventListener('error', () => {
        clearTimeout(readyTimer);
        const mediaError = audio.error;
        reject(new Error('Media element error ' + (mediaError ? mediaError.code : 'unknown')));
      }, { once: true });
    });

    audio.src = url;
    audio.load();
    await waitForCanPlay;

    await audio.play();

    const playback = await new Promise((resolve, reject) => {
      const finish = (error) => {
        clearTimeout(playTimer);
        audio.removeEventListener('timeupdate', onTimeUpdate);
        if (error) reject(error);
        else resolve();
      };
      const onTimeUpdate = () => {
        if (audio.currentTime >= 0.15 && !audio.paused) finish();
      };
      audio.addEventListener('timeupdate', onTimeUpdate);
      playTimer = setTimeout(() => finish(new Error('Audio did not advance while playing')), playTimeout);
      onTimeUpdate();
    });

    const state = {
      readyState: audio.readyState,
      currentTime: audio.currentTime,
      paused: audio.paused,
      duration: Number.isFinite(audio.duration) ? audio.duration : null
    };
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    return state;
  }, { url: source.url, readyTimeout: READY_TIMEOUT_MS, playTimeout: PLAY_TIMEOUT_MS });

  if (result.readyState < 2) throw new Error(source.name + ': media data was not ready');
  if (result.currentTime < 0.15 || result.paused) {
    throw new Error(source.name + ': playback did not advance');
  }
  console.log('PASS ' + source.name + ': readyState=' + result.readyState +
    ', played-to=' + result.currentTime.toFixed(2) + 's');
}

async function main() {
  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required']
  });
  const page = await browser.newPage();
  const failures = [];
  page.on('requestfailed', request => {
    const errorText = request.failure()?.errorText || 'request failed';
    // Chromium reports net::ERR_ABORTED when pause()/src cleanup cancels the remaining media transfer after playback succeeds.
    if (!errorText.includes('ERR_ABORTED')) failures.push(request.url() + ': ' + errorText);
  });

  let failed = false;
  try {
    await page.setContent('<!doctype html><html><head><meta charset="utf-8"><title>UmmahSalah live audio playback smoke</title></head><body></body></html>');
    for (const source of SOURCES) {
      try {
        await playSample(page, source);
      } catch (error) {
        failed = true;
        console.error('FAIL ' + source.name + ': ' + (error && error.message ? error.message : String(error)));
      }
    }
    if (failures.length) {
      failed = true;
      for (const failure of failures) console.error('NETWORK FAIL ' + failure);
    }
  } finally {
    await browser.close();
  }

  if (failed) process.exitCode = 1;
  else console.log('PASS real Chromium playback advanced for all ' + SOURCES.length + ' live Quran audio samples.');
}

if (require.main === module) {
  main().catch(error => {
    console.error(error);
    process.exitCode = 1;
  });
}

module.exports = { READY_TIMEOUT_MS, PLAY_TIMEOUT_MS, playSample };
