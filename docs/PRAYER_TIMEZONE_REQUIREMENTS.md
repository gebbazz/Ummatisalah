# UmmahSalah — Prayer-time timezone reliability requirements

Status: Active project requirement, introduced in RP-108.

## Rules
- Resolve prayer-time offsets from each selected mosque's IANA timezone, never from the device timezone when a valid zone is supplied.
- Treat bare `GMT` / `UTC` output from `Intl.DateTimeFormat` as offset zero.
- Preserve fractional offsets, including UTC+05:30, UTC+05:45, UTC-03:30 and UTC-02:30.
- Correctly handle daylight saving transitions in northern and southern hemisphere zones.
- Include the IANA timezone in the solar calculation cache key so a result calculated for one zone cannot be reused for another zone with identical coordinates/date/method inputs.
- Keep mosque-local prayer dates and times separate from the user's device-local date and time.
- Do not silently represent an invalid timezone as a valid local prayer time. Validate IANA identifiers when adding discovered/custom mosques.
- Do not change calculation method, Asr juristic method, high-latitude rule, mosque offsets, Adhan adjustments, or verified congregation schedules as part of timezone fixes.

## Regression coverage
- UTC remains UTC even when the device timezone is simulated as UTC-05:00.
- Asia/Kathmandu (+05:45), Asia/Kolkata (+05:30), America/St_Johns (-03:30/-02:30), Europe/Copenhagen (CET/CEST), and Australia/Sydney (AEDT/AEST).
- Northern and southern DST state is checked in summer and winter.
- Identical coordinates/date with UTC and Asia/Kolkata must produce prayer times separated by the correct 330 minutes and use distinct solar-cache entries.
- Embedded/downloadable service-worker parity and RP-108 version/cache metadata remain aligned in every release.
