# RP-126 — Al-Mulk 30-Ayah live playback coverage

## Goal
Verify a medium-length Surah in the actual UmmahSalah Quran player for both protected reciters, extending RP-125's Al-Fatihah and Al-Bayyinah tests.

## Al-Mulk test
- Surah: 67 (Al-Mulk)
- Ayahs: 30
- Reciters: Saad al-Ghamdi and Yasir al-Dawsari
- Loader: app's numeric Surah field
- Playback: app's actual Play Full Surah control
- Expected media: EveryAyah real network MP3 URLs 067001.mp3 through 067030.mp3, in order
- Pass conditions per reciter: 30 ordered track-created events, 30 ended events, zero media errors and idle Play Full Surah control after completion.

## Fixture boundary
The Quran API text payload is synthetic placeholder data used only to populate the app's UI rows and playlist. It is not presented as Quran text. EveryAyah audio requests are not mocked.

## Runtime
The per-Surah browser wait is 15 minutes; GitHub Actions live audio job timeout is 30 minutes.

## Existing coverage retained
- Al-Fatihah: 7 Ayahs, both reciters
- Al-Bayyinah: 8 Ayahs, both reciters

## Validation
Pending Node regression, Chromium mobile/desktop browser regression, and real EveryAyah live audio workflow. Do not claim Al-Mulk passed until logs confirm 30/30 for both reciters with zero errors.

## Scope limits
Even a successful RP-126 CI run verifies only these three Surahs in CI Chromium. It does not prove all 114 Surahs or physical Android/iOS behavior.
