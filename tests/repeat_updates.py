"""Repeated release-critical probes, with fresh storage per audit."""
import os
from playwright.sync_api import sync_playwright
from browser_migration import run_migration_audit
from browser_upgrade import run_upgrade_audit
from browser_writer_lifecycle import run_writer_lifecycle_audit
with sync_playwright() as p:
    browser=getattr(p,os.getenv('IDC_BROWSER','chromium')).launch()
    try:
        for repetition in range(2):
            run_writer_lifecycle_audit(browser)
            run_migration_audit(browser)
            run_upgrade_audit(browser)
            print('Release-critical repetition',repetition+1,'passed',flush=True)
    finally:browser.close()
