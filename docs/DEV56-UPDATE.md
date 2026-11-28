# Dev56 update system

Continues Dev55 (`e151deda3bf02d67ef1a96efbefa9dd541e4d13f`) at the existing Pages URL and scope. No storage key, player schema, Home Screen identity or coaching engine changes.

Settings → Check for Updates → Install Update. The online check reads uncached `release.json` independently of the active worker. It distinguishes the running shell, installed worker, waiting worker and published build. Offline or inconsistent publication does not report up to date. A waiting release must be strictly newer and match the published version and build digest. Installation rechecks publication, exclusive writer access, training/assessment/casual activity, pending file import and open dialogs, then saves primary and checkpoint before activation. The worker independently checks its complete inventory and single requesting app window. Rejection restores controls; a delayed controller change has a recovery watchdog.

`python tools/release_build.py` deterministically seals HTML and all module aliases with SHA-256 in the worker and public manifest. `--check` rejects stale metadata. A corrupted download removes only its own incomplete generation. Same-version replacement cannot overwrite existing assets. Older dev releases cannot replace a newer cached generation. HTML and modules remain cache-first within the installed generation. Activation retires old asset caches after complete installation; this is not a rollback feature. Player storage and unrelated caches are untouched.

Dev55 has no update button. Bootstrap uses its existing worker's normal activation after all old app windows close. Do not delete/reinstall the Home Screen app. Authentic pinned Dev55-to-candidate browser coverage uses the original commit's assets, saved state, interrupted native game and local archive. Synthetic isolated generations additionally exercise changed module bytes, two successive manual updates, interrupted/corrupt downloads, incorrect online metadata, active gameplay, storage failure, extra windows, HTTP outage and socket disconnection. These tests do not publish artificial live releases.

The Sol52 browser assertion now uses the independently sealed release manifest and exact title equality. Historical fixture assertions remain historical. Migration failures print writer state, primary comparison, recovery fence state and Web Locks inventory; diagnostics do not loosen the held-writer assertion.

CI checks sealed assets, every Node test, full Chromium and WebKit suites. Main pushes also run `tools/verify_live.py`, which independently downloads the published manifest, HTML, worker and every module and checks exact hashes with bounded propagation retries. A green PR check does not prove live deployment.

## Release process

1. Increment visible version, run `python tools/release_build.py`, review all changes.
2. Run `python tools/release_build.py --check`, `node --test tests/*.test.mjs`, both full browser suites (Playwright 1.51.0 as pinned in CI), and repeat migration/update probes.
3. Merge only after all required automated checks pass. Verify the actual Pages build and `python tools/verify_live.py`, then record the exact commit and evidence in project status.
4. Physical iPhone acceptance remains separate: export backup in the existing Home Screen app; close other IDC windows; close/reopen online; verify Dev56, data, Settings update controls and Walkthrough; reopen offline. On the next genuine release, use Check for Updates → Install Update and verify automatic reload and retained data. Diagnose a failed bootstrap; do not uninstall.

## Limits

SHA-256 pins deployment consistency; it is not a signing or server trust system. A consistently stale CDN can still serve an older consistent release manifest; cache bypass reduces but cannot eliminate that risk. No rollback or device-wide backup is promised. Safari and installed Home Screen data can differ. Browser WebKit is not a physical iPhone. Large archives and retention remain governed by Dev55's exact-backup and two-year/six-month compaction rules.
