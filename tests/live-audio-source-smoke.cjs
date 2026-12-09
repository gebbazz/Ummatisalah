'use strict';

const RECITERS = Object.freeze([
  {
    name: 'Saad al-Ghamdi',
    folder: 'Ghamadi_40kbps'
  },
  {
    name: 'Yasir al-Dawsari',
    folder: 'Yasser_Ad-Dussary_128kbps'
  }
]);

// Representative samples: opening, well-known long Surah verse, short Surah opening,
// and final Surah verse. This is a source-prefix check, not a full-Surah playback test.
const AYAH_SAMPLES = Object.freeze([
  { label: 'Al-Fatihah 1:1', file: '001001.mp3' },
  { label: 'Al-Baqarah 2:255', file: '002255.mp3' },
  { label: 'Al-Ikhlas 112:1', file: '112001.mp3' },
  { label: 'An-Nas 114:6', file: '114006.mp3' }
]);

const SOURCES = Object.freeze(RECITERS.flatMap(reciter =>
  AYAH_SAMPLES.map(sample => ({
    name: reciter.name + ' — ' + sample.label,
    reciter: reciter.name,
    ayah: sample.label,
    url: 'https://everyayah.com/data/' + reciter.folder + '/' + sample.file
  }))
));

function hasMp3Signature(bytes) {
  const data = Buffer.from(bytes);
  if (data.length >= 3 && data.subarray(0, 3).toString('ascii') === 'ID3') return true;
  for (let i = 0; i + 1 < data.length; i++) {
    if (data[i] === 0xff && (data[i + 1] & 0xe0) === 0xe0 && (data[i + 1] & 0x06) !== 0) {
      return true;
    }
  }
  return false;
}

async function readPrefix(response, maxBytes = 4096) {
  if (!response.body) throw new Error('Audio response has no readable body');
  const reader = response.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (total < maxBytes) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = Buffer.from(value);
      const remaining = maxBytes - total;
      const selected = chunk.subarray(0, remaining);
      chunks.push(selected);
      total += selected.length;
      if (selected.length < chunk.length) break;
    }
  } finally {
    try { await reader.cancel(); } catch {}
  }
  return Buffer.concat(chunks, total);
}

async function checkSource(source) {
  const response = await fetch(source.url, {
    headers: { Range: 'bytes=0-4095', 'User-Agent': 'UmmahSalah-live-audio-smoke/1.0' },
    signal: AbortSignal.timeout(15000)
  });
  const contentType = (response.headers.get('content-type') || '').toLowerCase();
  if (!response.ok) {
    throw new Error(source.name + ': HTTP ' + response.status + ' ' + response.statusText);
  }
  if (response.status !== 200 && response.status !== 206) {
    throw new Error(source.name + ': unexpected HTTP status ' + response.status);
  }
  if (contentType.includes('text/html') || contentType.includes('application/json')) {
    throw new Error(source.name + ': provider returned a non-audio content type: ' + contentType);
  }
  const prefix = await readPrefix(response);
  if (prefix.length < 128) {
    throw new Error(source.name + ': response prefix too small (' + prefix.length + ' bytes)');
  }
  if (!hasMp3Signature(prefix)) {
    throw new Error(source.name + ': response does not begin with a recognized MP3 ID3/frame signature');
  }
  console.log('PASS ' + source.name + ': HTTP ' + response.status +
    ', content-type=' + (contentType || 'unspecified') +
    ', inspected-bytes=' + prefix.length);
}

async function main() {
  let failed = false;
  for (const source of SOURCES) {
    try {
      await checkSource(source);
    } catch (error) {
      failed = true;
      console.error('FAIL ' + source.name + ': ' + (error && error.message ? error.message : String(error)));
    }
  }
  if (failed) process.exitCode = 1;
  else console.log('PASS all ' + SOURCES.length + ' configured live EveryAyah samples returned recognizable MP3 data.');
}

if (require.main === module) {
  main().catch(error => {
    console.error(error);
    process.exitCode = 1;
  });
}

module.exports = { RECITERS, AYAH_SAMPLES, SOURCES, hasMp3Signature, readPrefix };
