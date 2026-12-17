"""Real service-worker lifecycle audit using the actual release assets.

Only the cache generation and inert shell/module markers differ between served
generations. No production deployment or network outside this local server.
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread, Lock, Event
from urllib.parse import urlsplit
import re
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent.parent/'tools'))
from release_build import seal
from functools import lru_cache
import socket
from time import monotonic

def wait_async(page, predicate, description, timeout=30):
    # Await the boolean itself, not a truthy Promise/JSHandle. Playwright's
    # polling semantics can differ between versions and browser engines.
    end=monotonic()+timeout
    while monotonic()<end:
        if page.evaluate(predicate) is True:
            return
        page.wait_for_timeout(100)
    raise AssertionError('Timed out: '+description)

SITE=Path(__file__).resolve().parent.parent/'site'

def run_upgrade_audit(browser):
    state={'generation':901,'fail':False,'failed':0,'disconnect':False,'dropped':0,'manifest_offset':0,'corrupt':False}
    lock=Lock()
    failed_request=Event()

    @lru_cache(maxsize=None)
    def generation_files(generation):
        files={str(p.relative_to(SITE)):p.read_bytes() for p in SITE.rglob('*') if p.is_file()}
        content=files['index.html'].decode()
        content=re.sub(r'2\.0\.0-dev\d+', '2.0.0-dev'+str(generation), content)
        files['index.html']=content.replace('</head>','<meta name="idc-audit-generation" content="'+str(generation)+'"></head>',1).encode()
        files['idc.mjs']+=('\n// IDC_GENERATION_PROBE_'+str(generation)+'\n').encode()
        return seal(files)

    class Handler(SimpleHTTPRequestHandler):
        protocol_version='HTTP/1.1'

        def log_message(self,*args):
            pass

        def end_headers(self):
            self.send_header('Cache-Control','no-store')
            super().end_headers()

        def do_GET(self):
            path=urlsplit(self.path).path
            if path=='/observer.html':
                payload=b'<!doctype html><title>Uncontrolled upgrade observer</title>'
                self.send_response(200)
                self.send_header('Content-Type','text/html')
                self.send_header('Content-Length',str(len(payload)))
                self.end_headers()
                self.wfile.write(payload)
                return
            if not path.startswith('/site/'):
                self.send_error(404)
                return
            self.path=self.path[len('/site'):]
            path=urlsplit(self.path).path
            with lock:
                generation=state['generation']
                disconnect=state['disconnect']
                if disconnect:state['dropped']+=1
                fail=state['fail']
                unavailable=fail and path!='/sw.js'
                if unavailable:
                    state['failed']+=1
            if disconnect:
                self.close_connection=True
                try:self.connection.shutdown(socket.SHUT_RDWR)
                except OSError:pass
                return
            if unavailable:
                failed_request.set()
                self.send_error(503,'Synthetic interrupted precache')
                return
            file='index.html' if path=='/' else path.lstrip('/')
            try:
                with lock:manifest_offset=state['manifest_offset'];corrupt=state['corrupt']
                payload=generation_files(generation+manifest_offset if file=='release.json' else generation)[file]
                if corrupt and file=='engine/engine.mjs':payload+=b'\n// corrupted publication'
            except KeyError:self.send_error(404);return
            self.send_response(200)
            self.send_header('Content-Type','text/html; charset=utf-8' if file=='index.html' else 'application/json' if file=='release.json' else 'text/css' if file.endswith('.css') else 'image/webp' if file.endswith('.webp') else 'text/javascript; charset=utf-8')
            self.send_header('Content-Length',str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)

    class AuditServer(ThreadingHTTPServer):
        request_queue_size=256

    server=AuditServer(('127.0.0.1',0),partial(Handler,directory=str(SITE)))
    thread=Thread(target=server.serve_forever,daemon=True)
    thread.start()
    origin='http://127.0.0.1:'+str(server.server_port)
    url=origin+'/site/index.html'
    ctx=None
    try:
        ctx=browser.new_context(viewport={"width":390,"height":844},is_mobile=True,has_touch=True)
        page=ctx.new_page()
        page.goto(url)
        if page.locator('#idcWalkthrough').is_visible():
            page.locator('#idcWalkthroughSkip').click()
        page.wait_for_function("navigator.serviceWorker.controller!==null && typeof idcWriter!=='undefined' && idcWriter==='held'")
        def cache_probe(p,gen):
            result=p.evaluate("""async gen=>{
              const scope=new URL('/site/',location.origin),name='IDC:assets:2.0.0-dev'+gen,names=await caches.keys();
              if(!names.includes(name))return {shell:null,module:false,keys:0,names};
              const cache=await caches.open(name);
              const shell=await cache.match(new URL('index.html',scope).href),mod=await cache.match(new URL('idc.mjs?v=2.0.0-dev',scope).href);
              const html=shell?await shell.text():'',js=mod?await mod.text():'';
              return {shell:html.match(/name="idc-audit-generation" content="(\d+)"/)?.[1]??null,module:js.includes('IDC_GENERATION_PROBE_'+gen),keys:(await cache.keys()).length};
            }""",gen)
            assert result['shell']==str(gen) and result['module'] and result['keys']>=160, (gen,result)
        def probe(p,gen):
            actual=p.locator('meta[name=idc-audit-generation]').get_attribute('content')
            module=p.evaluate("async g=>(await fetch('./idc.mjs?v=2.0.0-dev',{cache:'no-store'}).then(r=>r.text())).includes('IDC_GENERATION_PROBE_'+g)",gen)
            assert actual==str(gen) and module, {'expected':gen,'shell':actual,'module':module,'url':p.url}

        cache_probe(page,901)
        probe(page,901)
        page.evaluate("()=>{data.__upgradeAudit='keep';if(!save(false)||!checkpointData())throw Error('Could not save synthetic profile');localStorage.setItem('dartsCoachV4','LEGACY-UPGRADE-SENTINEL')}")
        page.evaluate("async()=>{const c=await caches.open('OTHER:unrelated');await c.put('./unrelated',new Response('keep'))}")
        # Generation 902 is available as a worker script but required assets
        # return 503. Require server-observed failure before asserting isolation.
        with lock:
            state.update(generation=902,fail=True)
        page.evaluate("async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update()}")
        assert failed_request.wait(20), 'No failed precache request reached the synthetic server'
        wait_async(page,"async()=>{const r=await navigator.serviceWorker.getRegistration();return (await caches.keys()).includes('IDC:assets:2.0.0-dev901')&&!r.installing&&!r.waiting}",'failed installation settles')
        with lock:
            assert state['failed']>0, state
        # Keep the original controlled client alive. Navigate a second tab
        # during the failed update, then close it before starting generation 903.
        failed_tab=ctx.new_page()
        failed_tab.goto(url+'?audit=failed-install')
        if failed_tab.locator('#idcWalkthrough').is_visible():
            failed_tab.locator('#idcWalkthroughSkip').click()
        failed_tab.wait_for_function('navigator.serviceWorker.controller!==null')
        probe(failed_tab,901)
        failed_tab.close()
        probe(page,901)
        assert page.evaluate("data.__upgradeAudit==='keep'")
        # Generation 903 succeeds but must remain waiting while old clients exist.
        with lock:
            state.update(generation=903,fail=False)
        page.evaluate("async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update()}")
        wait_async(page,"async()=>{const r=await navigator.serviceWorker.getRegistration();return !!r.waiting&&r.waiting.state==='installed'}",'new worker installed and waiting')
        assert page.evaluate("async()=>{const keys=await caches.keys();return keys.includes('IDC:assets:2.0.0-dev901')&&keys.includes('IDC:assets:2.0.0-dev903')}")
        waiting=page.evaluate("""async()=>{
          const r=await navigator.serviceWorker.getRegistration(),w=r.waiting;
          const channel=new MessageChannel();
          const answer=new Promise(resolve=>channel.port1.onmessage=e=>resolve(e.data));
          w.postMessage({type:'IDC_ASSET_STATUS'},[channel.port2]);
          return await Promise.race([answer,new Promise(resolve=>setTimeout(()=>resolve({error:'No worker inventory response',state:w.state,url:w.scriptURL}),5000))]);
        }""")
        assert waiting.get('generation')=='IDC:assets:2.0.0-dev903' and waiting.get('stored',0)>=160 and not waiting.get('missing'), waiting
        cache_probe(page,903)
        other=ctx.new_page()
        other.goto(url+'?audit=old-client')
        if other.locator('#idcWalkthrough').is_visible():
            other.locator('#idcWalkthroughSkip').click()
        other.wait_for_function("navigator.serviceWorker.controller!==null")
        probe(other,901)
        probe(page,901)
        assert other.evaluate("localStorage.getItem('dartsCoachV4')")== 'LEGACY-UPGRADE-SENTINEL'
        observer=ctx.new_page()
        observer.goto(origin+'/observer.html')
        assert observer.evaluate('navigator.serviceWorker.controller===null')
        other.close()
        page.close()
        # Wait from an uncontrolled same-origin page, so opening the next
        # client cannot race with the old worker's release of its last client.
        wait_async(observer,"async()=>{const r=await navigator.serviceWorker.getRegistration('./site/');const keys=await caches.keys();return !!r?.active&&r.active.state==='activated'&&!r.waiting&&keys.includes('IDC:assets:2.0.0-dev903')&&!keys.includes('IDC:assets:2.0.0-dev901')&&!keys.includes('IDC:assets:2.0.0-dev902')}",'new worker activation and old cache retirement')
        cache_probe(observer,903)
        page=ctx.new_page()
        page.goto(url+'?audit=activated-generation')
        if page.locator('#idcWalkthrough').is_visible():
            page.locator('#idcWalkthroughSkip').click()
        observer.close()
        page.wait_for_function("navigator.serviceWorker.controller!==null && typeof idcWriter!=='undefined' && idcWriter==='held'")
        probe(page,903)
        assert page.evaluate("data.__upgradeAudit==='keep' && localStorage.getItem('dartsCoachV4')==='LEGACY-UPGRADE-SENTINEL'")
        assert page.evaluate("async()=>!!await (await caches.open('OTHER:unrelated')).match('./unrelated')")
        # Dev56 manual update: a second window must prevent activation.
        with lock:
            state.update(generation=904,fail=False)
        page.evaluate("show('settings')")
        page.locator('#idcCheckUpdate').click()
        page.locator('#idcApplyUpdate').wait_for(state='visible',timeout=60000)
        assert '2.0.0-dev904' in page.locator('#idcUpdateStatus').inner_text()
        other=ctx.new_page()
        other.goto(url+'?audit=manual-other-window')
        if other.locator('#idcWalkthrough').is_visible():
            other.locator('#idcWalkthroughSkip').click()
        other.wait_for_function('navigator.serviceWorker.controller!==null')
        page.locator('#idcApplyUpdate').click()
        page.wait_for_function("document.getElementById('idcUpdateStatus').textContent.includes('Close other open IDC')")
        probe(page,903)
        other.close()
        page.locator('#idcApplyUpdate').click()
        page.wait_for_function("document.getElementById('idcInstalledVersion')?.textContent==='2.0.0-dev904' && navigator.serviceWorker.controller!==null && typeof idcWriter!=='undefined' && idcWriter==='held'",timeout=60000)
        probe(page,904)
        assert page.evaluate("data.__upgradeAudit==='keep' && localStorage.getItem('dartsCoachV4')==='LEGACY-UPGRADE-SENTINEL'")
        page.evaluate("show('settings')")
        page.locator('#idcCheckUpdate').click()
        page.wait_for_function("document.getElementById('idcUpdateStatus').textContent.includes('You are up to date: 2.0.0-dev904')")
        # Independent online metadata must prevent a false latest-version claim.
        with lock:state.update(manifest_offset=1)
        page.locator('#idcCheckUpdate').click()
        page.wait_for_function("document.getElementById('idcUpdateStatus').textContent.includes('not ready to install')")
        assert page.locator('#idcApplyUpdate').is_hidden()
        with lock:state.update(manifest_offset=0,generation=905,corrupt=True)
        page.locator('#idcCheckUpdate').click()
        page.wait_for_function("document.getElementById('idcUpdateStatus').textContent.includes('download failed')",timeout=60000)
        probe(page,904)
        assert page.evaluate("data.__upgradeAudit==='keep'")
        with lock:state.update(generation=906,corrupt=False)
        page.locator('#idcCheckUpdate').click()
        page.locator('#idcApplyUpdate').wait_for(state='visible',timeout=60000)
        # An unfinished casual game and a session both fence activation.
        page.evaluate("casualGames.start('301',1)")
        page.locator('#idcApplyUpdate').click()
        page.wait_for_function("document.getElementById('idcUpdateStatus').textContent.includes('Finish or end')")
        page.evaluate("casualGames.clear();$('quickStartAverage').value='q60';startQuickFromAverage();quickChoice='Bull Accuracy';$('quickDuration').value='300';startQuickPlay();show('settings')")
        # Hold the second check in flight. A previous rejection must disappear
        # immediately, even on a slow connection.
        page.evaluate("""()=>{const original=window.fetch;
          window.fetch=(...args)=>{
            if(!String(args[0]).includes('release.json'))return original(...args);
            window.fetch=original;
            return new Promise(resolve=>window.__resumeReleaseCheck=()=>resolve(original(...args)));
          }}""")
        page.locator('#idcApplyUpdate').click()
        page.wait_for_function("typeof window.__resumeReleaseCheck==='function'")
        assert 'Checking the update' in page.locator('#idcUpdateStatus').inner_text()
        page.evaluate("window.__resumeReleaseCheck()")
        page.wait_for_function("document.getElementById('idcUpdateStatus').textContent.includes('Finish or end')")
        page.evaluate("finishSession(false);show('settings')")
        # Storage failure must leave the old release usable without a stuck dialog.
        page.evaluate("window.__oldCheckpoint=checkpointData;checkpointData=()=>false")
        page.locator('#idcApplyUpdate').click()
        page.wait_for_function("document.getElementById('idcUpdateStatus').textContent.includes('Could not verify saved')")
        assert not page.evaluate("!!document.querySelector('dialog[open]')")
        page.evaluate("checkpointData=window.__oldCheckpoint")
        # A worker acknowledgement without controllerchange must not trap the
        # player behind an unclosable modal. Simulate that lifecycle failure.
        page.evaluate("""async()=>{
          const reg=await navigator.serviceWorker.getRegistration();window.__auditWaiting=reg.waiting;
          window.__auditPost=reg.waiting.postMessage;
          reg.waiting.postMessage=function(message,ports){
            if(message.type==='IDC_APPLY_UPDATE')ports[0].postMessage({ok:true});
            else return window.__auditPost.call(this,message,ports);
          };
        }""")
        page.locator('#idcApplyUpdate').click()
        page.wait_for_function("document.getElementById('idcUpdateStatus').textContent.includes('Close and reopen the app to finish')",timeout=25000)
        assert not page.evaluate("!!document.querySelector('dialog[open]')")
        assert page.locator('#idcCheckUpdate').is_enabled()
        page.evaluate("()=>{window.__auditWaiting.postMessage=window.__auditPost}")
        page.locator('#idcApplyUpdate').click()
        page.wait_for_function("document.getElementById('idcInstalledVersion')?.textContent==='2.0.0-dev906' && document.readyState!=='loading' && typeof idcWriter!=='undefined' && idcWriter==='held'",timeout=60000)
        probe(page,906)
        assert page.evaluate("data.__upgradeAudit==='keep' && localStorage.getItem('dartsCoachV4')==='LEGACY-UPGRADE-SENTINEL'")
        print('Independent update probes: second successive manual upgrade, inconsistent online metadata, corrupted module, active casual/training fences, failed checkpoint and activation watchdog passed')
        print('Dev56 manual update audit: waiting version, multi-window rejection, reload, verified latest version and player data survival passed')
        # Deny every runtime request at the real origin. Verify the outage
        # with an uncached probe, then navigate using only the installed worker.
        # This is distinct from Playwright network-emulation/airplane mode.
        with lock:
            state.update(fail=True)
        assert page.evaluate("async()=>{try{return (await fetch('./unavailable-audit-probe',{cache:'no-store'})).status===503}catch(e){return true}}")
        page.goto(url+'?audit=origin-unavailable')
        if page.locator('#idcWalkthrough').is_visible():
            page.locator('#idcWalkthroughSkip').click()
        page.wait_for_function("navigator.serviceWorker.controller!==null && typeof idcWriter!=='undefined' && idcWriter==='held'")
        probe(page,906)
        page.locator('#navTechnique').click()
        page.locator('#idcQuestion').fill('Checkout 81 with 2 darts')
        page.locator('#idcAsk').click()
        assert 'legal finish' in page.locator('#idcAnswer').inner_text()
        assert page.evaluate("data.__upgradeAudit==='keep'")
        # Deny the transport itself: even the worker script and every
        # uncached probe must fail at the socket, rather than return HTTP 503.
        with lock:
            state.update(disconnect=True)
        assert page.evaluate("async()=>{try{await fetch('./transport-disconnected-probe',{cache:'no-store'});return false}catch(e){return true}}")
        with lock:
            assert state['dropped']>0, state
        page.goto(url+'?audit=transport-disconnected')
        if page.locator('#idcWalkthrough').is_visible():
            page.locator('#idcWalkthroughSkip').click()
        page.wait_for_function("navigator.serviceWorker.controller!==null && typeof idcWriter!=='undefined' && idcWriter==='held'")
        probe(page,906)
        page.locator('#navTechnique').click()
        page.locator('#idcQuestion').fill('Checkout 81 with 2 darts')
        page.locator('#idcAsk').click()
        assert 'legal finish' in page.locator('#idcAnswer').inner_text()
        assert page.evaluate("data.__upgradeAudit==='keep'")
        print('Real worker upgrade audit: interrupted precache, waiting generation, old tabs, consistent activation, origin outage, transport disconnection and profile survival passed')
    finally:
        if ctx is not None:
            ctx.close()
        server.shutdown()
        server.server_close()
        thread.join(timeout=5)
