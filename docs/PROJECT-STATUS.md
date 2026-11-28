# Intelligent Darts Coach state

Updated 28 November 2026. Dev56 candidate on `dev56-in-app-update`, PR #29. Base Dev55: `e151deda3bf02d67ef1a96efbefa9dd541e4d13f`. Current release version: `site/release.json` (validated against all actual bytes by CI).

Priority: reliable updates in the existing iPhone Home Screen installation, without deletion or player data loss. Continue the existing application. Do not restart or replace the independent coaching engine. Live URL remains https://tribalspamdex.github.io/Intelligent-Darts-Coach/site/index.html.

Implemented: manual updates, independent online release identity, sealed runtime assets, safe activation and download rejection, authentic Dev55 upgrade coverage, successive synthetic upgrades, deployment verification. See DEV56-UPDATE.md and the current PR checks for acceptance evidence. Do not infer deployed state from this document or a commit alone: run `python tools/verify_live.py`.

Known handover failures: exact-title fixture fixed using release manifest. Earlier WebKit migration writer timeout is under reproducibility investigation; failure diagnostics added without increasing timeout or relaxing writer protection. Three isolated migration runs on pinned Playwright 1.51.0 passed before any writer changes. Do not claim that alone proves the original failure's cause.

Preserve zero running cost, offline operation, private local player data, independent intelligence, hidden skill tiers, verified Quick Play contribution to Mastery, Walkthrough, backups, Undo and retention (two years of details, six-month compaction batches, summary statistics retained). Physical iPhone update acceptance is owner-only and remains distinct from automated WebKit results.
