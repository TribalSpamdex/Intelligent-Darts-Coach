"""Reproduce the Dev56 scoring and record discrepancies through native gameplay."""
def run_dev57_audit(browser):
    ctx = browser.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
    try:
        p = ctx.new_page()
        p.goto('http://127.0.0.1:8765/index.html')
        p.wait_for_function("idcWriter==='held' && !!window.IDCPolicy")
        p.locator('#idcWalkthroughSkip').click()
        p.evaluate("""()=>{activeStage='legs';$('assessmentScreen').classList.remove('hidden');
          data.assessment.warmup.complete=true;renderAssessment();
          for(const n of [180,81,40]){assessmentKeypadEntry=String(n);assessmentLegScore()}
          chooseCheckoutDarts(1);confirmCheckoutDarts()}""")
        assert p.evaluate("data.assessment.legs.length===2 && data.assessment.legs[0].won")
        p.locator('#aUndo').click()
        assert p.evaluate("data.assessment.legs.length===1 && assessmentLegCurrent().remaining===40 && assessmentLegCurrent().dartsUsed===6 && !assessmentLegCurrent().won && !assessmentLegCurrent().finished")
        ctx.close()
        ctx = browser.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
        p = ctx.new_page()
        p.goto('http://127.0.0.1:8765/index.html')
        p.wait_for_function("idcWriter==='held' && !!window.IDCPolicy")
        p.locator('#idcWalkthroughSkip').click()
        p.evaluate("document.getElementById('quickStartAverage').value='q20';startQuickFromAverage()")
        def start(name):
            p.evaluate("""name=>{quickChoice=name;$('quickDuration').value='300';startQuickPlay();playExercise()}""", name)
            assert p.evaluate("activeGame.name") == name
        def finish():
            p.evaluate("finishSession(false);finishView()")
        start('101 Sprint')
        assert p.evaluate("possibleCheckoutIn(101,DC19_TUNABLE['101 Sprint'].min)")
        def visit(score):
            for digit in str(score):
                p.locator('.scoreKeys').get_by_role('button',name=digit,exact=True).click()
            p.get_by_role('button',name='Record Visit',exact=True).click()
        visit(61)
        assert p.evaluate("activeGame.remaining===40 && activeGame.used===3")
        visit(40)
        p.locator('#checkoutChoices').get_by_role('button',name='1',exact=True).click()
        p.locator('#checkoutConfirmBtn').click()
        assert p.evaluate("data.games[0].details.used===4 && data.games[0].win && data.games[0].remaining===0")
        assert p.evaluate("""async()=>{const {extraQuickRounds}=await import('./v62-evidence.mjs');
        return extraQuickRounds(window.IDCTrainingBridge.snapshot(),dateKey())[0].metrics[0].hits===1}""")
        p.locator('#undoButton').click()
        assert p.evaluate("data.games.length===0 && activeGame.remaining===40 && activeGame.used===3")
        visit(60)
        assert p.evaluate("activeGame.busts===1 && activeGame.used===6 && activeGame.remaining===40")
        finish()
        start('Double-In 201')
        p.evaluate("""()=>{padSet('140');dc591OpeningSubmit();dc591Select(20,1);dc591Confirm();
          padSet('61');doubleInVisit();chooseCheckoutDarts(2);confirmCheckoutDarts();
          session().activityStarted=Date.now()-301000;trainingTimer();nextExercise()}""")
        p.locator('#idcSessionCheck').get_by_role('button',name='Felt rushed or under pressure').click()
        assert 'Saved' in p.locator('#idcSessionCheck').inner_text()
        p.evaluate("finishView();renderRecords()")
        assert p.evaluate("""()=>{const metric=label=>Array.from($('recordOverview').querySelectorAll('.kpi,.recordStat')).find(e=>e.textContent.includes(label))?.querySelector('strong').textContent;
           return metric('100+ visits')==='1'&&metric('140+ visits')==='1'}""")
        p.reload()
        p.wait_for_function("idcWriter==='held' && !!window.IDCPolicy")
        assert p.evaluate("data.idcCoachMemory.reflections.filter(r=>r.kind==='quick'&&r.answer==='pressure').length===1")
        start('Setup Shot')
        p.evaluate("""()=>{const score=Array.from({length:181},(_,n)=>n).find(n=>validVisit(n)&&activeGame.remaining-n>=2&&activeGame.remaining-n<=activeGame.goal);
         for(const n of [0,score]){padSet(String(n));scoringVisit()}}""")
        assert p.evaluate("""()=>{const [miss,hit]=data.games.slice(-2);return recordMetrics(miss).length===0 && recordMetrics(hit)[0].value===hit.scores[0]}""")
        finish()
        start('Bull Blackjack')
        p.evaluate("new40Dart(50);new40Dart(25);new40Dart(50)")
        assert p.evaluate("""()=>{const [hit,bust]=data.games.slice(-2);return recordMetrics(hit)[0].value===50 && recordMetrics(bust).length===0}""")
        finish()
        start('Doubles Survival')
        p.evaluate("""()=>{survivalDart(true);const seen=data.games.length;while(data.games.length===seen)survivalDart(false)}""")
        assert p.evaluate("recordMetrics(data.games.at(-1))[0].label==='Highest single hit'")
        finish()
        start('Last Dart Rescue')
        result=p.evaluate("""()=>{const positions=[];for(let i=0;i<5;i++){const g=activeGame,n=g.targets[g.index],correct=n===50?'BULL':'D'+n/2;
            const choices=()=>[...$('gameControls').querySelectorAll('button')].filter(x=>x.getAttribute('onclick')?.startsWith('rescueAim'));
            const buttons=choices(),index=buttons.findIndex(b=>b.textContent===correct);
            renderTraining();if(choices()[index].textContent!==correct)throw Error('Choice moved during redraw');
            positions.push(index);choices()[index].click();rescueDart(true)}
          return [positions,data.games.at(-1).details.hits]}""")
        assert set(result[0])=={0,1} and result[1]==5, result
        print('Dev57 scored sprint, bust, Undo, assessment leg transition, historic visit counters, personal bests, rescue choices and saved Quick Play check-in passed')
    finally:
        ctx.close()
