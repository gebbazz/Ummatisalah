# RP-97 — congregation-schedule provenance audit

Date: 3 December 2026  
Branch: `rp-97-unverified-iqamah-assistant-guard`

## Findings from source inspection

The static `MOSQUES` array in `index.html` contains 147 mosque records. None of those 147 records currently sets an explicit `scheduleVerified: true` or `scheduleVerified: false` property.

The rendering and reminder logic uses the expression:

```js
mosque.scheduleVerified !== false
```

That means a missing property (`undefined`) is currently treated as verified. This is a permissive compatibility default, not proof that each stored Iqamah offset or Jumu'ah time was checked against a current mosque-authorized timetable.

The array's opening comment labels it a "VERIFIED DENMARK MOSQUES DATASET", but the same array also contains international mosque records. Many records contain a website URL, but a website field alone does not establish that the specific hard-coded Iqamah offsets or Jumu'ah times were transcribed from an authoritative timetable. The repository currently does not store per-field source URLs, source retrieval dates, validity periods, or verification status for those records.

## RP-97 code corrections

RP-97 closes known leaks for records explicitly marked `scheduleVerified: false` (including OSM-discovered mosques):
- Iqamah arrival alerts, vibration and notification triggers are skipped.
- Adhan-to-Iqamah countdown windows are skipped; the next-prayer countdown remains Adhan-based.
- The next-prayer Iqamah field and iOS widget show the localized unverified label instead of a derived time.
- Friday Khutbah reminders do not use an unverified Jumu'ah value.
- Rafiki's Jumu'ah answer returns the localized unverified label instead of inventing a time.
- Rafiki's mosque-switch summary does not report unverified Jumu'ah/Iqamah values.
- Missing Jumu'ah Iqamah is no longer estimated as Khutbah + 25 minutes in the prayer view or Rafiki response.

Regression assertions were added to `tests/service-worker-cache-policy.test.js`.

## Important unresolved decision — do not silently change

The 147 built-in records remain permissively treated as verified because they lack explicit provenance metadata. Changing the default to fail-closed would suppress congregation schedules across the built-in directory, including records that may have mosque-authorized timetable data. Marking records verified without checking their sources would be equally unsafe.

Before changing this default, build a per-record provenance inventory. For each mosque, establish:
1. The authoritative timetable source (prefer the mosque's own current timetable).
2. Which fields are actually supported (individual Iqamah offsets, Jumu'ah Khutbah, Jumu'ah Iqamah).
3. The date/season or validity period of the source.
4. The retrieval/verification date.
5. Whether the source is official, mosque-authorized, user-entered or merely a directory/website link.

Preserve the Masjid Al-Iman official schedule and any other independently confirmed mosque-authorized records. Do not invent replacements. Where evidence is missing, use an explicit unverified status after planning a safe migration that does not destroy user-entered offsets or official schedule data.

## Validation status

- Inline JavaScript syntax parsing: passed (three inline scripts).
- Regression tests: seven passed in GitHub Actions: https://github.com/gebbazz/Ummatisalah/actions/runs/47167189993.
- Static data audit: 147 built-in mosque records; 0 explicit verification flags in the static array.
- Browser/device tests: not run; no browser automation tool is available in this session.
- Live mosque timetable verification: not run.
- Production deployment: not performed.
