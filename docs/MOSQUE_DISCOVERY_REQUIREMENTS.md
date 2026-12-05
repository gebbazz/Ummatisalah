# UmmahSalah — Worldwide mosque discovery requirements

Status: Active project requirement, introduced in RP-111.

## Search quality and validation
- Treat Nominatim geocoding coordinates as untrusted input: require finite latitude in [-90, 90] and longitude in [-180, 180].
- Validate timezone identifiers with Intl.DateTimeFormat itself. Do not reject a valid IANA identifier only because it lacks a slash; UTC and Etc timezone names are valid.
- Do not add a discovered mosque if its coordinates or timezone cannot be validated.
- Keep OpenStreetMap attribution visible on results.
- Do not invent Iqamah or Jumu'ah times, offsets, or congregation verification. Discovered OSM records remain unverified until a user supplies the mosque's own timetable.
- Normalize names using Unicode normalization and Unicode letter/number classes so Latin, Arabic and other scripts can be compared consistently.
- Remove duplicate OSM records with the same normalized name within 150 metres; for unnamed records, only treat near-identical coordinates within 30 metres as duplicates.
- Check candidates against existing saved/built-in mosques using the same conservative duplicate rules.
- Rank named candidates before unnamed records and then by distance from the searched place; apply the 40-result display limit after ranking and deduplication.
- Preserve distinct mosques with the same name when they are geographically separated.

## Reliability
- Preserve multiple Overpass endpoint fallback behavior and bounded request timeouts.
- Bound Nominatim geocoding with a 12-second timeout; skip malformed coordinate records and choose the first coordinate-valid geocoder result.
- Validate Nominatim bounding boxes before building Overpass queries. If bounds are absent, malformed, inverted or unusable, use a bounded coordinate-centred fallback clamped to legal latitude/longitude ranges.
- Coordinate-to-timezone lookup may retry one transient failure only, with a 10-second timeout per attempt and a short delay. Continue requiring Intl.DateTimeFormat validation; never substitute the device timezone for an unresolved mosque timezone.
- Do not silently select a result; the user must inspect and explicitly add each candidate.
- Preserve timezone lookup validation and local calculation engine behavior.
- Keep mosque-local prayer dates/times separate from the device timezone.
- Never modify existing user favorites, custom mosque records, prayer settings or verified congregation schedules while cleaning search results.

## Regression coverage
- Coordinate bounds, invalid coordinates, malformed/inverted geocoder bounding boxes and clamped fallback bounds.
- Valid UTC/Etc timezone identifiers, invalid timezone names, transient timezone lookup retry success and invalid-zone rejection.
- Unicode mosque-name normalization for Latin and Arabic text.
- Duplicate same-name nearby OSM objects, unnamed duplicate coordinate records, saved-mosque duplicates and geographically distinct mosques sharing a name.
- Named-first and distance ranking.
- Global search must use validated timezone identifiers and deduplicated nearest-first candidates.
