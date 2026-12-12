# Intelligent Darts Coach state

## Dev61 · 12 December 2026

The starting point was Dev60, commit `f44b17c74066141b6d7f4df25a5d0aac48174589`. Live verification matched all 93 files before work began.

- Copying or selecting a backup reads the current player data. A changed profile clears the previous preview. Restore checks the current round, both types of Undo and the short-session budget before replacing saved data.
- Unsubmitted digits stay with their round. A new session starts with a clear keypad. The short plan refreshes after readiness changes and reports the actual warm-up duration.
- Match history and removal cover both visit totals and exact darts. Saving or removing a leg invalidates stale Coach results. Pending inner and outer singles use the same scoring rules before and after a restore.
- The board simulation in `tests/dev61-match.test.mjs` checks 33,847 combinations. It covers totals from 0 to 180 and busts and finishes with one, two or three darts for each starting score from 2 to 182.
- `tests/browser_dev61.py` checks the fixes on a disposable phone-sized profile. The gameplay matrix checks all 42 Quick Play games across 343 configurations, including the round saved for Undo. The upgrade test in `tests/browser_sol51.py` starts from the original Dev60 files with saved practice, a recorded leg and a pending dart. It reopens offline and checks Undo.
- On local WebKit, Playwright’s offline switch produced an internal navigation error even for a minimal service worker that returned a fixed page. The separate server outage and socket disconnection tests exercise offline operation directly. Physical iPhone installation and airplane mode still require device verification.

## Earlier releases

Dev60 included visit totals in Coach match statistics. Dev59 introduced match recording, finish rehearsal and short coached practice.

Dev58 saves confirmed Checkout Climb dart counts, recognises recorded checkout attempts in the evidence ledger, counts confirmed 180s in both lower visit milestones, and skips empty round records and Quick Play check-ins.

Dev57 adds visit scoring to 101 Sprint, cross-leg assessment Undo, corrected records, mixed answer positions in Last Dart Rescue and an optional Quick Play check-in. Detailed history is read using the corrected rules. Older compacted summaries without enough information to establish a corrected personal best cannot recreate the original throws. The release tests exercise the Settings update from the original Dev56 build and a saved profile reopened offline.

Dev56 release on 28 November 2026, PR #29. Base Dev55: `e151deda3bf02d67ef1a96efbefa9dd541e4d13f`. Current release version: `site/release.json` (validated against all actual bytes by CI).

Priority: reliable updates in the existing iPhone Home Screen installation, without deletion or player data loss. Continue the existing application. Do not restart or replace the independent coaching engine. Live URL remains https://tribalspamdex.github.io/Intelligent-Darts-Coach/site/index.html.

Implemented: manual updates, independent online release identity, sealed runtime assets, safe activation and download rejection, authentic Dev55 upgrade coverage, successive synthetic upgrades, deployment verification. See DEV56-UPDATE.md and the current PR checks for acceptance evidence. Do not infer deployed state from this document or a commit alone: run `python tools/verify_live.py`.

Known handover failures: exact-title fixture fixed using release manifest. Earlier WebKit migration timeout was not reproduced in three isolated runs or a full pinned-engine suite. An independent retained-document probe exposes a lifecycle defect: the old code holds its writer lock until document destruction, which pagehide does not guarantee. The app now releases explicitly on pagehide, fences late pending grants and reacquires on persisted pageshow with the original stale-primary check. The retained-document probe also reproduced the WebKit teardown race: after close/reload the app remained readonly despite matching primary and an empty Web Locks inventory. The immediate ifAvailable request had lost a transient teardown race and never retried. Acquisition now queues for up to one second with cancellation; it never steals a lock or relaxes the stale-primary check. New probes demonstrate failure before and protection after. The historical CI failure lacked diagnostics, so exact attribution of that particular run remains unproven.

Preserve zero running cost, offline operation, private local player data, independent intelligence, hidden skill tiers, verified Quick Play contribution to Mastery, Walkthrough, backups, Undo and retention (two years of details, six-month compaction batches, summary statistics retained). Physical iPhone update acceptance is owner-only and remains distinct from automated WebKit results.

Release-critical probes run twice again per browser in CI. The privacy inventory was extended to validate the public hash-only release manifest and the single reviewed same-origin timestamp request; no player data is sent.
