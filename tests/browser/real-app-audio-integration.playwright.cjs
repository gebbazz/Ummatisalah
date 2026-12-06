'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '../..');
const READY_TIMEOUT_MS = 25000;
const PLAY_PROGRESS_SECONDS = 0.15;

function startServer() {
  const server = http.createServer((req, res) => {
    const pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    const target = path.resolve(ROOT, '.' + pathname);
    if (!target.startsWith(ROOT + path.sep) && target !== ROOT) {
      res.writeHead(403).end('Forbidden');
      return;
    }
    const file = target === ROOT ? path.join(ROOT, 'index.html') : target;
    const types = {
      '.html': 'text/html; charset=utf-8',
      '.js': 'text/javascript; charset=utf-8',
      '.css': 'text/css; charset=utf-8',
      '.json': 'application/json',
      '.jpg': 'image/jpeg',
      '.png': 'image/png',
      '.svg': 'image/svg+xml'
    };
    fs.readFile(file, (error, data) => {
      if (error) { res.writeHead(404).end('Not found'); return; }
      res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
      res.end(data);
    });
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}

function mockSurahPayload() {
  const arabic = [
    'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
    'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ',
    'الرَّحْمَٰنِ الرَّحِيمِ'
  ];
  const english = [
    'In the name of Allah, the Most Merciful.',
    'All praise is for Allah, Lord of all worlds.',
    'The Most Merciful.'
  ];
  return {
    code: 200,
    status: 'OK',
    data: [
      { ayahs: arabic.map((text, i) => ({ numberInSurah: i + 1, text })) },
      { ayahs: english.map((text, i) => ({ numberInSurah: i + 1, text })) },
      { ayahs: arabic.map((_, i) => ({ numberInSurah: i + 1, audio: 'https://audio.fixture/' + String(i + 1).padStart(3, '0') + '.mp3' })) }
    ]
  };
}

async function configureRoutes(page) {
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.hostname === '127.0.0.1' || url.hostname === 'localhost') return route.continue();
    if (url.hostname === 'cdn.tailwindcss.com') {
      return route.fulfill({
        status: 200,
        contentType: 'application/javascript',
        body: "window.tailwind = window.tailwind || {}; const style = document.createElement('style'); style.textContent = '.hidden{display:none!important}'; document.head.appendChild(style);"
      });
    }
    if (url.hostname === 'api.alquran.cloud') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockSurahPayload())
      });
    }
    if (url.hostname === 'api.quran.com') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ audio_files: [] }) });
    }
    if (url.hostname === 'everyayah.com') return route.continue();
    return route.abort();
  });
}

async function verifyReciterPlayback(page, reciter) {
  await page.locator('#quran-reciter-select').selectOption(reciter.id);
  await page.waitForFunction(() => document.querySelectorAll('#quran-verses-box .quran-ayah-row').length >= 3, null, { timeout: 15000 });

  const firstRow = page.locator('#quran-verses-box .quran-ayah-row').first();
  await firstRow.locator('.play-ayah-btn').click();

  await page.waitForFunction(progress => {
    const audio = window.__quranAudio;
    return audio && audio.readyState >= 2 && !audio.paused && audio.currentTime >= progress;
  }, PLAY_PROGRESS_SECONDS, { timeout: READY_TIMEOUT_MS });

  const audioState = await page.evaluate(() => ({
    src: window.__quranAudio?.src || '',
    readyState: window.__quranAudio?.readyState ?? 0,
    currentTime: window.__quranAudio?.currentTime ?? 0,
    paused: window.__quranAudio?.paused ?? true,
    error: window.__quranAudio?.error?.code ?? null
  }));

  const expected = 'https://everyayah.com/data/' + reciter.directory + '/001001.mp3';
  if (audioState.src !== expected) {
    throw new Error(reciter.name + ': app selected unexpected audio URL: ' + audioState.src);
  }
  if (audioState.readyState < 2 || audioState.paused || audioState.currentTime < PLAY_PROGRESS_SECONDS) {
    throw new Error(reciter.name + ': app audio did not reach playing state: ' + JSON.stringify(audioState));
  }

  await page.waitForTimeout(500);
  const floatingDiagnostics = await page.evaluate(() => ({
    events: window.__quranIntegrationEvents || [],
    className: document.getElementById('quranFloatingCtrl')?.className || 'missing',
    playerHtml: document.getElementById('quranFloatingCtrl')?.innerHTML?.slice(0, 400) || '',
    audio: {
      src: window.__quranAudio?.src || '',
      paused: window.__quranAudio?.paused ?? true,
      readyState: window.__quranAudio?.readyState ?? 0,
      currentTime: window.__quranAudio?.currentTime ?? 0
    }
  }));
  const floating = page.locator('#quranFloatingCtrl');
  if (await floating.evaluate(el => el.classList.contains('hidden'))) {
    throw new Error(reciter.name + ': floating player stayed hidden after real playback: ' + JSON.stringify(floatingDiagnostics));
  }

  const pause = page.locator('#quran-pause-btn');
  await pause.click();
  await page.waitForFunction(() => window.__quranAudio?.paused === true, null, { timeout: 5000 });
  const pausedAt = await page.evaluate(() => window.__quranAudio.currentTime);
  await pause.click();
  await page.waitForFunction(value => {
    const audio = window.__quranAudio;
    return audio && !audio.paused && audio.currentTime > value + 0.1;
  }, pausedAt, { timeout: 8000 });

  await page.locator('#quran-stop-btn').click();
  await page.waitForFunction(() => {
    const audio = window.__quranAudio;
    const bar = document.getElementById('quranFloatingCtrl');
    return audio && audio.paused && audio.currentTime === 0 && bar?.classList.contains('hidden');
  }, null, { timeout: 5000 });

  console.log('PASS app integration ' + reciter.name +
    ': source URL matched, readyState=' + audioState.readyState +
    ', playback=' + audioState.currentTime.toFixed(2) + 's, pause/resume/stop and floating player passed');
}

async function main() {
  const { server, port } = await startServer();
  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required']
  });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const pageErrors = [];
  const mediaResponses = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('response', response => {
    if (response.url().includes('everyayah.com/data/')) {
      mediaResponses.push({ url: response.url(), status: response.status() });
    }
  });
  page.on('requestfailed', request => {
    const errorText = request.failure()?.errorText || '';
    // A transfer can be aborted when the user stops playback; playback readiness is asserted before stop.
    if (!errorText.includes('ERR_ABORTED') && request.url().includes('everyayah.com')) {
      pageErrors.push(request.url() + ': ' + errorText);
    }
  });

  try {
    await configureRoutes(page);
    await page.addInitScript(() => {
      localStorage.setItem('salam_danmark_state_v1', JSON.stringify({ activeTab: 'prayers', lang: 'en' }));
      localStorage.setItem('ummahsalah_last_seen_app_version', '2026.12.05-RP117');
      window.__quranIntegrationEvents = [];
      window.addEventListener('quran:audio-created', () => {
        window.__quranIntegrationEvents.push('audio-created');
        const audio = window.__quranAudio;
        if (audio) {
          audio.addEventListener('play', () => window.__quranIntegrationEvents.push('play'));
          audio.addEventListener('pause', () => window.__quranIntegrationEvents.push('pause'));
        }
      });
    });
    await page.goto('http://127.0.0.1:' + port + '/index.html', { waitUntil: 'domcontentloaded' });
    await page.locator('button[data-tab="habits"]').click();
    await page.waitForFunction(() => document.querySelectorAll('#quran-verses-box .quran-ayah-row').length >= 3, null, { timeout: 20000 });

    await verifyReciterPlayback(page, {
      id: 'everyayah.saad-al-ghamdi',
      directory: 'Ghamadi_40kbps',
      name: 'Saad al-Ghamdi'
    });
    await verifyReciterPlayback(page, {
      id: 'everyayah.yasir-al-dawsari',
      directory: 'Yasser_Ad-Dussary_128kbps',
      name: 'Yasir al-Dawsari'
    });

    if (pageErrors.length) throw new Error('Browser errors: ' + pageErrors.join(' | '));
    if (mediaResponses.length < 2) throw new Error('Expected real EveryAyah media responses; observed ' + mediaResponses.length);
    for (const response of mediaResponses) {
      if (response.status < 200 || response.status >= 400) {
        throw new Error('Unexpected EveryAyah HTTP status ' + response.status + ' for ' + response.url);
      }
    }
    console.log('PASS real app integration: ' + mediaResponses.length + ' EveryAyah media responses observed');
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}

if (require.main === module) {
  main().catch(error => {
    console.error(error);
    process.exitCode = 1;
  });
}
