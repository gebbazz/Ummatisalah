# Exact next action

Milestone: RP-218 — Private staging entrypoint, authentication and migration design review

Gate: verify RP-217 exact-head CI completed green (six jobs), exact published full-source restore and owner instructions. If CI failed or changed, reconcile before proceeding. Owner approval for RP-218 required. This is design and local synthetic testing only: no Worker deployment, activation of routes or Access policies, remote migration, provider activation, production probes, real pushes or production changes.

1. Review the existing non-deployable staging template and RP-216 local reference; distinguish signed authentication and physical database identity from fixture evidence. Prepare separate staging-only entrypoint and authentication contract design with fail-closed verification, route coverage, bounded timeouts and redacted evidence.
2. Prepare a separate synthetic-only staging migration design and owner checklist; do not execute SQL remotely. Exact staging binding, distinct HTTPS origin and owner authorization must be established before any runtime or migration action. No production imports, provider or push capabilities.
3. Preserve official Masjid Al-Iman and all existing app functions; actual provider and physical-device acceptance remain held.
4. Run local synthetic regression, update all continuation records and produce next numbered full-source restore. Publication requires explicit owner authorization. Hourly development remains paused, weekly/monthly reviews unchanged.
