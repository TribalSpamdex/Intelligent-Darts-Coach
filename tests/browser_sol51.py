"""Independent rendered probes and actual dev50-tree update, synthetic data only."""
import json
import subprocess
from pathlib import Path
from functools import partial,lru_cache
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from urllib.parse import urlsplit
from browser_upgrade import wait_async

BASELINE='3695ed4fbe2b516c4d66fc6397374daf283bed4b'
SITE=Path(__file__).resolve().parent.parent/'site'

def ready(page):
    page.wait_for_function("typeof idcWriter!=='undefined' && idcWriter==='held' && !!window.IDCPrecision && !!window.IDCPolicy")
    if page.locator('#idcWalkthrough').is_visible(): page.locator('#idcWalkthroughSkip').click()

def run_sol51_audit(browser):
    ctx=browser.new_context(viewport={"width":390,"height":844},is_mobile=True,has_touch=True)
    try:
        page=ctx.new_page();page.goto('http://127.0.0.1:8765/index.html');ready(page)
        page.evaluate("""()=>{
          $('quickStartAverage').value='q60';startQuickFromAverage();data.assessment.completedAt=Date.now()-90*DAY_MS;
          data.games=[];data.sessions=[];
          const now=Date.now();
          for(let age=55;age>=0;age--){const at=now-age*DAY_MS-1000,day=dateKey(at),id='sol51-target-'+age,hits=age<28?3:12;
           data.sessions.push({id,quick:true,quickGame:'Target Mastery',start:at-1000,date:day});
           data.games.push({name:'Target Mastery',sessionId:id,quick:true,at,day,offsetMinutes:new Date(at).getTimezoneOffset(),completion:'natural',benchmark:false,masteryMode:'segment',thrown:15,hits,targetLog:Array.from({length:15},(_,i)=>({ring:'D',target:16,hit:i<hits}))});
          }save(false);window.IDCPrecision.invalidate();show('technique');
        }""")
        page.wait_for_function("document.getElementById('idcBrief').innerText.includes('Check D16')")
        assert '84/420' in page.locator('#idcBrief').inner_text()
        assert page.evaluate("window.IDCPolicy.preferredDrills().doubles")=='Doubles Streak'
        page.locator('#idcBrief').get_by_role('button',name='Check D16',exact=True).click()
        assert page.evaluate("session().quick && session().plan[0].seconds===300 && activeGame.mode==='segment' && activeGame.ring==='D' && activeGame.target===16")
        page.locator('#exerciseIntro').get_by_role('button',name='Play',exact=True).click()
        page.locator('#gameControls').get_by_role('button',name='Hit',exact=True).click()
        page.locator('#undoButton').click()
        assert page.evaluate('activeGame.thrown===0 && activeGame.targetLog.length===0')
        page.locator('#gameControls').get_by_role('button',name='Miss',exact=True).click()
        page.reload();ready(page)
        assert page.evaluate("session().quick && activeGame.target===16 && activeGame.thrown===1")
        page.evaluate("finishSession(false);show('progress')")
        assert 'D16' in page.locator('#dc23MasteryProgress').inner_text()
        page.evaluate("""()=>{
          data.games=[];data.sessions=[];const now=Date.now();
          for(const age of [0,1,7,8,14,15,21,22]){const at=now-age*DAY_MS-1000,day=dateKey(at),id='sol51-fixed-'+age;
           data.sessions.push({id,quick:true,quickGame:'Scoring Challenge',start:at-1000,date:day});
           data.games.push({name:'Scoring Challenge',sessionId:id,quick:true,at,day,offsetMinutes:new Date(at).getTimezoneOffset(),completion:'natural',benchmark:true,visits:10,points:900,scores:Array(10).fill(90)});
          }save(false);window.IDCPrecision.invalidate();show('quick');
        }""")
        assert page.evaluate("dc501PressureEligibility().allowed && dc501PressureEligibility().source==='repeated-fixed-quick-play'")
        assert page.locator('#quickGames').get_by_role('button',name='501 Pressure',exact=True).is_visible()
        page.evaluate("data.games=data.games.slice(0,1);save(false);window.IDCPrecision.invalidate();renderQuick()")
        assert not page.locator('#quickGames').get_by_role('button',name='501 Pressure',exact=True).count()
        # Native validation rejects an impossible bull mark before snapshot/trace.
        page.evaluate("""()=>{quickChoice='Cricket Countdown';$('quickDuration').value='300';startQuickPlay();playExercise();activeGame.targets=[25];activeGame.marks=[0];activeGame.index=0;save(false);renderTraining()}""")
        before=page.evaluate('JSON.stringify(activeGame)')
        page.evaluate('newGameDart(3)')
        assert page.evaluate('JSON.stringify(activeGame)')==before
        assert not page.locator('#gameControls').get_by_role('button',name='Treble (+3)',exact=True).count()
        page.locator('#gameControls').get_by_role('button',name='Bullseye (+2)',exact=True).click()
        assert page.evaluate('activeGame.thrown===1 && activeGame.skillTrace.length===1')
        page.locator('#undoButton').click();assert page.evaluate('activeGame.thrown===0 && activeGame.skillTrace.length===0')
        page.evaluate("finishSession(false);show('technique')")
        for width in [320,375,390,430]:
            page.set_viewport_size({"width":width,"height":844})
            page.locator('#idcQuestion').fill('What target should I practise next?')
            page.locator('#idcAsk').click()
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),width
            assert 'No repeated recent exact-target decline' in page.locator('#idcAnswer').inner_text()
        print('SOL51 rendered actions: contextual D16 recommendation, exact-target launch, input, Undo, reload, fixed Quick Play 501 gate, bull mark rejection and 320/375/390/430 widths passed')
    finally:ctx.close()

def run_pinned51_upgrade_audit(browser):
    run_pinned_upgrade(browser, "dev50", BASELINE)

def run_pinned52_upgrade_audit(browser):
    run_pinned_upgrade(browser, "dev51", "3fa01585ae05384f468746f083d9994d9fa63e9c")

def run_pinned53_upgrade_audit(browser):
    run_pinned_upgrade(browser, "dev52", "407265875ece199fc2c9e268402dbdde166d49ff")

def run_pinned54_upgrade_audit(browser):
    run_pinned_upgrade(browser, 'dev53', 'b69596969c24829a7603475331383eef78a75ba3')

def run_pinned55_upgrade_audit(browser):
    run_pinned_upgrade(browser, 'dev54', '1321f09fd7c811a14c52e4ed6e171a50761fffd7')

def run_pinned56_upgrade_audit(browser):
    run_pinned_upgrade(browser, 'dev55', 'e151deda3bf02d67ef1a96efbefa9dd541e4d13f')

def run_pinned57_upgrade_audit(browser):
    run_pinned_upgrade(browser, 'dev56', '4ff7ea27a25759df03d2fc3f9a37400e08c3f8b6')

def run_pinned58_upgrade_audit(browser):
    run_pinned_upgrade(browser, 'dev57', 'bd049bb08f65217504eb39e55afa72440e2e9ed0')

def run_pinned59_upgrade_audit(browser):
    run_pinned_upgrade(browser, 'dev58', '61845c9918ff27825da5d778576ded10b9666a23')

def run_pinned61_upgrade_audit(browser):
    run_pinned_upgrade(browser, 'dev60', 'f44b17c74066141b6d7f4df25a5d0aac48174589')

def run_pinned62_upgrade_audit(browser):
    run_pinned_upgrade(browser, 'dev61', '3b1ff67096472ae86d4bb965116708d188f3c0cc')

def run_pinned63_upgrade_audit(browser):
    run_pinned_upgrade(browser, 'dev62', '84e183ca7f58ceeaff9f41bbfcca1036581b1510')

def run_pinned_upgrade(browser, source_version, source_commit):
    import os, re, socket
    version=re.search(r"IDC:assets:2\.0\.0-(dev\d+)",(SITE/'sw.js').read_text()).group(1)
    state={'candidate':False,'disconnect':False,'dropped':0}
    @lru_cache(maxsize=None)
    def baseline(path):
        archive=os.environ.get('IDC_ARCHIVED_BASELINE' if source_version=='dev50' else 'IDC_ARCHIVED_'+source_version.upper())
        return (Path(archive)/'site'/path).read_bytes() if archive else subprocess.check_output(['git','show',source_commit+':site/'+path],cwd=SITE.parent)
    class Handler(SimpleHTTPRequestHandler):
        def log_message(self,*args):pass
        def do_GET(self):
            if state['disconnect']:
                state['dropped']+=1
                self.close_connection=True
                try:self.connection.shutdown(socket.SHUT_RDWR)
                except OSError:pass
                return
            path=urlsplit(self.path).path
            if path=='/observer.html':
                payload=b'<!doctype html><title>Upgrade observer</title>'
            elif not path.startswith('/site/'):
                self.send_error(404);return
            elif not state['candidate']:
                try:payload=baseline(path[len('/site/'): ] or 'index.html')
                except subprocess.CalledProcessError:self.send_error(404);return
            else:
                self.path=self.path[len('/site'):]
                return super().do_GET()
            mime='text/html' if path.endswith('.html') or path=='/' else self.guess_type(path) if path.endswith(('.webp','.css','.json')) else 'text/javascript'
            self.send_response(200);self.send_header('Content-Type',mime);self.send_header('Cache-Control','no-store');self.send_header('Content-Length',str(len(payload)));self.end_headers();self.wfile.write(payload)
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(SITE)))
    thread=Thread(target=server.serve_forever,daemon=True);thread.start()
    ctx=browser.new_context(viewport={"width":390,"height":844},is_mobile=True,has_touch=True)
    url='http://127.0.0.1:'+str(server.server_port)+'/site/index.html'
    try:
        page=ctx.new_page();page.goto(url);ready(page)
        page.wait_for_function('navigator.serviceWorker.controller!==null')
        assert source_version in page.title()
        page.evaluate("""()=>{$('quickStartAverage').value='q60';startQuickFromAverage();data.__sol51Upgrade='keep';localStorage.setItem('dartsCoachV4','SOL51-LEGACY');quickChoice='Shanghai Combo';$('quickDuration').value='300';startQuickPlay();playExercise();shanghaiDart(true)}""")
        if source_version in ('dev56','dev57','dev58','dev60','dev61','dev62'):
            page.evaluate("finishSession(false);finishView();show('settings')")
            if source_version in ('dev61','dev62'):
                page.evaluate("""()=>{
                  quickChoice='Scoring Challenge';$('quickDuration').value='300';
                  startQuickPlay();playExercise();
                  for(let i=0;i<10;i++){padSet('60');recordScore()}
                  finishSession(false);finishView();show('settings')
                }""")
                assert page.evaluate("data.games.some(g=>g.name==='Scoring Challenge' && g.visits===10)")
            if source_version in ('dev60','dev61','dev62'):
                page.evaluate("""()=>{
                  show('technique');$('matchPractice').open=true;
                }""")
                box=page.locator('#matchPracticeBody')
                tap=lambda name:box.get_by_role('button',name=name,exact=True).click()
                tap('Start recording leg')
                box.get_by_label('Visit score').fill('100')
                tap('Record visit')
                tap('Save leg · opponent finished')
                tap('Start recording leg')
                tap('Dart by dart')
                tap('S20')
                assert page.evaluate("data.idcCoachMemory.matchBook.draft.pending.length===1")
                page.evaluate("show('settings')")
            player="()=>JSON.stringify([data.__sol51Upgrade,data.games,data.sessions,data.skills,data.assessment,data.days,data.throwingHand,data.idcCoachMemory])"
            if source_version=='dev62':
                page.evaluate("localStorage.setItem('IDC:greeting:v1','Alex');localStorage.setItem('IDC:quick-pins:v1',JSON.stringify(['Scoring Challenge','Bull Accuracy']))")
            before=page.evaluate(player)
            state['candidate']=True
            page.locator('#idcCheckUpdate').click()
            page.locator('#idcApplyUpdate').wait_for(state='visible',timeout=60000)
            page.locator('#idcApplyUpdate').click()
            # WebKit can expose the new title before the player script has run.
            # Wait for the new document, its storage lock and the coaching module.
            page.wait_for_function("version=>document.title.endsWith(version)&&document.readyState!=='loading'&&typeof idcWriter!=='undefined'&&idcWriter==='held'&&!!window.IDCPrecision",arg=version,timeout=60000)
            assert before==page.evaluate(player)
            state['disconnect']=True
            page.reload();ready(page)
            assert before==page.evaluate(player) and version in page.title()
            if source_version in ('dev61','dev62'):
                assert page.locator('#ghHero').is_visible()
                if source_version=='dev62':
                    assert 'Alex' in page.locator('#ghHello').inner_text()
                    assert page.locator('#ghFaves button:not(.gh-add)').count()==2
                    assert page.locator('#home > #ghDays button').count()==7
                    page.locator('#ghDays .gh-today').click()
                    page.locator('#ghSheet').get_by_role('button',name='Training days').click()
                    assert page.locator('#days input').first.is_visible()
                    page.locator('#ghBackup > summary').click()
                    assert page.locator('#autoBackupStatus').is_visible()
                    page.locator('#navHome').click()
                assert page.locator('#ghGraph b').inner_text()=='60.0'
                assert page.evaluate("localStorage.getItem('dartsCoachV4')==='SOL51-LEGACY'")
                assert page.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--mint').trim().length>0")
                assert page.evaluate("""async()=>{const img=new Image();img.src='./ghost-hero.webp';
                  await img.decode();return img.naturalWidth>0}""")
                page.locator('#ghRange').click()
                assert page.locator('#ghRange').inner_text()=='30 days'
                page.locator('#ghShortcuts .gh-link').click()
                page.locator('#ghSearch').fill('Scoring Challenge')
                assert page.locator('#quickGames .gh-game').count()==1
                page.locator('#quickGames .gh-pin').click()
                page.locator('#navHome').click()
                assert 'Scoring Challenge' not in page.locator('#ghFaves').inner_text()
                assert before==page.evaluate(player)
            if source_version in ('dev60','dev61','dev62'):
                page.locator('#navTechnique').click()
                page.locator('#matchPractice summary').click()
                box.get_by_role('heading',name='481 left',exact=True).wait_for(state='visible')
                assert box.get_by_label('Saved leg').locator('option').count()==1
                tap('Undo last entry')
                assert page.evaluate("data.idcCoachMemory.matchBook.draft.pending.length===0")
            if source_version=='dev58':
                page.locator('#navTechnique').click()
                page.locator('#matchPractice summary').click()
                page.locator('#matchPracticeBody').get_by_role('button',name='Start recording leg').click()
                assert page.evaluate("data.idcCoachMemory.matchBook.draft.start===501 && data.__sol51Upgrade==='keep'")
            print('Verified manual update from original '+source_version+' with saved practice and offline reopen')
            return
        trace_version='undefined' if source_version=='dev50' else '1'
        protocol_check="activeGame.skillProtocol?.version===1 && activeGame.skillProtocol?.name==='Shanghai Combo'" if source_version in ('dev52','dev53','dev54','dev55') else 'activeGame.skillProtocol===undefined'
        assert page.evaluate('activeGame.skillTrace.length===1 && activeGame.skillTraceVersion==='+trace_version+' && '+protocol_check)
        if source_version in ('dev52','dev53','dev54','dev55'):
            page.evaluate("async()=>{const m=await import('./storage-vault.mjs');await m.saveArchive(JSON.stringify({games:[],sessions:[],probe:'dev52-archive'}))}")
        state['candidate']=True
        page.evaluate("async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update()}")
        wait_async(page,"async()=>!!(await navigator.serviceWorker.getRegistration()).waiting",'actual '+version+' waiting')
        assert page.evaluate("async vs=>{const c=await caches.keys();return vs.every(v=>c.includes('IDC:assets:2.0.0-'+v))}",[source_version,version])
        observer=ctx.new_page();observer.goto(url.replace('/site/index.html','/observer.html'))
        assert observer.evaluate('navigator.serviceWorker.controller===null')
        page.close()
        wait_async(observer,"async()=>{const r=await navigator.serviceWorker.getRegistration('./site/');const keys=await caches.keys();return !!r.active&&!r.waiting&&keys.includes('IDC:assets:2.0.0-"+version+"')&&!keys.includes('IDC:assets:2.0.0-"+source_version+"')}",'actual '+version+' activation')
        page=ctx.new_page();page.goto(url);observer.close();ready(page)
        assert version in page.title()
        assert page.evaluate("data.__sol51Upgrade==='keep' && activeGame.skillTrace.length===1 && activeGame.skillTraceVersion==="+trace_version+" && ("+protocol_check+") && localStorage.getItem('dartsCoachV4')==='SOL51-LEGACY'")
        page.evaluate("show('train')")
        # Reopen pause is native behavior; resume, then finish using controls.
        if page.evaluate('!!session().pausedAt'):page.locator('#pauseButton').click()
        page.locator('#gameControls').get_by_role('button',name='Hit',exact=True).click()
        page.locator('#gameControls').get_by_role('button',name='Hit',exact=True).click()
        assert page.evaluate("data.games.length===1 && activeGame.skillTraceVersion===1 && activeGame.skillStartLives>0")
        assert page.evaluate("async()=>{const m=await import('./v62-evidence.mjs?v=2.0.0-dev');return m.extraQuickRounds(window.IDCTrainingBridge.snapshot(),dateKey()).length===1}")
        if int(version.removeprefix('dev'))>=52:
            assert page.evaluate("activeGame.skillProtocol?.version===1 && activeGame.skillProtocol?.name==='Shanghai Combo'")
            assert page.evaluate("data.games[0].skillProtocol?.version===1" if source_version in ('dev52','dev53','dev54','dev55') else "data.games[0].skillProtocol===undefined")
        if source_version in ('dev51','dev52','dev53','dev54','dev55'):
            if source_version in ('dev52','dev53','dev54','dev55'):
                assert page.evaluate("async()=>JSON.parse((await (await import('./storage-vault.mjs')).readArchive()).json).probe==='dev52-archive'")
            state['disconnect']=True
            assert page.evaluate("async()=>{try{await fetch('./transport-disconnected-probe',{cache:'no-store'});return false}catch(e){return true}}")
            assert state['dropped']>0
            page.goto(url+'?audit=dev52-transport-disconnected');ready(page)
            assert version in page.title() and page.evaluate("data.__sol51Upgrade==='keep' && activeGame.skillProtocol?.version===1")
            page.locator('#navTechnique').click();page.locator('#idcQuestion').fill('Are any weaknesses emerging?');page.locator('#idcAsk').click()
            assert 'warning' in page.locator('#idcAnswer').inner_text().lower()
            assert page.evaluate("async()=>{const m=await import('./storage-vault.mjs');const json=JSON.stringify({games:[],sessions:[],probe:'offline'});await m.saveArchive(json);return (await m.readArchive()).json===json}")
            print('SOL53 actual pinned '+source_version+'-to-'+version+' worker upgrade and disconnected Coach/IndexedDB passed; baseline='+source_commit)
        else:
            print('SOL51 actual pinned dev50-to-current worker upgrade: exact production assets, waiting activation, existing player state, legacy sentinel, old active trace completion and new-round metadata passed; baseline='+source_commit)
    finally:
        ctx.close();server.shutdown();server.server_close();thread.join(timeout=5)
