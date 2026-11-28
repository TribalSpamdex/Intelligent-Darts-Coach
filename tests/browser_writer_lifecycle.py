"""Retained outgoing documents must release their Web Lock at pagehide."""
from browser_sol51 import ready

def run_writer_lifecycle_audit(browser):
    ctx=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    try:
        old=ctx.new_page();old.goto('http://127.0.0.1:8765/index.html');ready(old)
        old.evaluate("data.__writerLifecycle='preserved';save(false);checkpointData()")
        # Retain the outgoing document, as a page cache may do. Browser-driven
        # destruction cannot be relied on as the app's release mechanism.
        old.evaluate("dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}))")
        old.wait_for_function("idcWriter==='released'")
        new=ctx.new_page();new.goto('http://127.0.0.1:8765/index.html');ready(new)
        assert new.evaluate("data.__writerLifecycle==='preserved'")
        new.evaluate("data.__writerLifecycle='new writer';save(false)")
        old.evaluate("dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}))")
        old.wait_for_function("idcWriter==='readonly'")
        assert old.evaluate("!save(false)")
        assert new.evaluate("JSON.parse(localStorage.getItem(KEY)).__writerLifecycle==='new writer'")
        new.close()
        old.reload()
        try:ready(old)
        except Exception:
            print('WRITER LIFECYCLE DIAGNOSTIC',old.evaluate("async()=>({writer:idcWriter,primaryMatches:localStorage.getItem(KEY)===idcLoadedPrimary,locks:await navigator.locks.query(),acquire:idcAcquireWriter.toString()})"),flush=True)
            raise
        assert old.evaluate("data.__writerLifecycle==='new writer'")
        print('Writer lifecycle: retained pagehide releases lock; replacement acquires; stale pageshow cannot overwrite; explicit reload recovers')
    finally:ctx.close()
