# Intelligent Darts Coach state

Updated 7 December 2026. Dev58 saves confirmed Checkout Climb dart counts, recognises recorded checkout attempts in the evidence ledger, counts confirmed 180s in both lower visit milestones, and skips empty round records and Quick Play check-ins.

Dev57 adds visit scoring to 101 Sprint, cross-leg assessment Undo, corrected records, mixed answer positions in Last Dart Rescue and an optional Quick Play check-in. Detailed history is read using the corrected rules. Older compacted summaries without enough information to establish a corrected personal best cannot recreate the original throws. The release tests exercise the Settings update from the original Dev56 build and a saved profile reopened offline.

Dev56 release on 28 November 2026, PR #29. Base Dev55: `e151deda3bf02d67ef1a96efbefa9dd541e4d13f`. Current release version: `site/release.json` (validated against all actual bytes by CI).

Priority: reliable updates in the existing iPhone Home Screen installation, without deletion or player data loss. Continue the existing application. Do not restart or replace the independent coaching engine. Live URL remains https://tribalspamdex.github.io/Intelligent-Darts-Coach/site/index.html.

Implemented: manual updates, independent online release identity, sealed runtime assets, safe activation and download rejection, authentic Dev55 upgrade coverage, successive synthetic upgrades, deployment verification. See DEV56-UPDATE.md and the current PR checks for acceptance evidence. Do not infer deployed state from this document or a commit alone: run `python tools/verify_live.py`.

Known handover failures: exact-title fixture fixed using release manifest. Earlier WebKit migration timeout was not reproduced in three isolated runs or a full pinned-engine suite. An independent retained-document probe exposes a lifecycle defect: the old code holds its writer lock until document destruction, which pagehide does not guarantee. The app now releases explicitly on pagehide, fences late pending grants and reacquires on persisted pageshow with the original stale-primary check. The retained-document probe also reproduced the WebKit teardown race: after close/reload the app remained readonly despite matching primary and an empty Web Locks inventory. The immediate ifAvailable request had lost a transient teardown race and never retried. Acquisition now queues for up to one second with cancellation; it never steals a lock or relaxes the stale-primary check. New probes demonstrate failure before and protection after. The historical CI failure lacked diagnostics, so exact attribution of that particular run remains unproven.

Preserve zero running cost, offline operation, private local player data, independent intelligence, hidden skill tiers, verified Quick Play contribution to Mastery, Walkthrough, backups, Undo and retention (two years of details, six-month compaction batches, summary statistics retained). Physical iPhone update acceptance is owner-only and remains distinct from automated WebKit results.

Release-critical probes run twice again per browser in CI. The privacy inventory was extended to validate the public hash-only release manifest and the single reviewed same-origin timestamp request; no player data is sent.
