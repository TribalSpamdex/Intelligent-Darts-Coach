"""Reproduce the Dev60 faults using disposable, phone-sized browser profiles."""
def run_dev61_audit(browser):
    ctx=browser.new_context(viewport={'width':393,'height':852},is_mobile=True,has_touch=True,timezone_id='Europe/London')
    try:
        page=ctx.new_page()
        errors=[]
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.on('dialog', lambda dialog: dialog.accept())
        page.goto('http://127.0.0.1:8765/index.html')
        ready="idcWriter==='held' && !!window.IDCPolicy"
        page.wait_for_function(ready)
        page.locator('#idcWalkthroughSkip').click()
        page.locator('#navTrain').click()
        page.evaluate("$('quickStartAverage').value='q100';startQuickFromAverage();show('train')")
        page.locator('#shortCoach summary').click()
        page.locator('#idcPreCheck summary').click()
        page.locator('#idcPreOptions button').last.click()
        assert 'readiness' in page.locator('#shortPlan').inner_text()
        page.locator('#idcPreOptions button').first.click()
        page.locator('#shortPlan').get_by_role('button',name='Start 15-minute practice').click()
        page.evaluate("playExercise();session().activityStarted=Date.now()-301000;trainingTimer()")
        assert '5-minute warm-up complete' in page.locator('#doneSummary').text_content()
        assert page.evaluate("validateRestore(JSON.stringify(data)).activeSession.shortCoachMinutes===15")
        page.evaluate("finishSession(false);finishView()")
        # Preserve an input while a round redraws. Discard it across new sessions.
        for game in ['Scoring Challenge','101 Sprint']:
            for _ in range(2):
                page.evaluate("name=>{quickChoice=name;$('quickDuration').value='300';startQuickPlay();playExercise()}",game)
                assert page.evaluate("$('scoreInput').value===''")
                page.evaluate("padDigit(8);padDigit(8);renderTraining()")
                assert page.evaluate("$('scoreInput').value==='88'")
                page.evaluate("finishSession(false);finishView()")
        # Exercise the real save, reload and Undo path. Backup text must not outlive a change.
        page.evaluate("quickChoice='Scoring Challenge';startQuickPlay();playExercise();generateBackup()")
        page.evaluate("padSet('60');recordScore()")
        assert page.evaluate("!$('backupText').value && $('backupOutput').classList.contains('hidden')")
        page.evaluate("selectBackup()")
        assert page.evaluate("JSON.parse($('backupText').value).game.points===60")
        assert page.evaluate("""()=>{
          const current=localStorage.getItem(KEY), fence=localStorage.getItem(RECOVERY_FENCE);
          for(const change of [x=>x.game.scores=null,x=>delete x.game.scores,x=>x.game.scores=[179],
             x=>x.game.points=20,x=>x.activeSession.dc75Undo.game.scores=null]){
            const input=clone(data);change(input);
            try{applyRestoredData(validateRestore(JSON.stringify(input)));return false}catch{}
            if(current!==localStorage.getItem(KEY)||fence!==localStorage.getItem(RECOVERY_FENCE)||activeGame.points!==60)return false;
          }
          return true;
        }""")
        page.reload()
        page.wait_for_function(ready)
        page.evaluate("show('train');if(session().pausedAt)pauseSession();undoGame()")
        assert page.evaluate('activeGame.points===0 && activeGame.scores.length===0')
        page.evaluate("finishSession(false);finishView()")
        # The coach used to keep an old answer after a visit-total leg changed.
        page.locator('#navTechnique').click()
        page.locator('#matchPractice summary').click()
        box=page.locator('#matchPracticeBody')
        tap=lambda name:box.get_by_role('button',name=name,exact=True).click()
        def ask(average):
            page.locator('#idcQuestion').fill('actual match statistics')
            page.locator('#idcAsk').click()
            assert 'Three-dart average '+average in page.locator('#idcAnswer').inner_text()
        for score,average in [(60,'60.0'),(90,'75.0')]:
            box.get_by_label('Starting score').select_option('101')
            tap('Start recording leg')
            entry=box.get_by_label('Visit score')
            entry.fill('179')
            entry.press('Enter')
            assert page.locator('#matchMessage').text_content()
            entry.fill(str(score))
            entry.press('Enter')
            assert not page.locator('#matchMessage').text_content()
            tap('Save leg · opponent finished')
            assert not page.locator('#idcAnswer').text_content()
            ask(average)
        assert '2 saved actual legs' in page.locator('#idcLegHistory').text_content()
        tap('Remove saved leg')
        assert not page.locator('#idcAnswer').text_content()
        ask('60.0')
        box.get_by_label('Starting score').select_option('101')
        tap('Start recording leg')
        tap('Dart by dart')
        tap('Treble')
        tap('T17')
        tap('Bull 50')
        tap('Save completed leg')
        assert page.evaluate('data.idcCoachMemory.state.legs.length===1')
        assert '2 saved actual legs' in page.locator('#idcLegHistory').text_content()
        tap('Remove saved leg')
        assert page.evaluate('data.idcCoachMemory.state.legs.length===0')
        ask('60.0')
        page.locator('#idcLegPanel').evaluate('e=>e.open=true')
        page.locator('#idcLegHistory button').click()
        assert page.evaluate('data.idcCoachMemory.matchBook.legs.length===0')
        assert not page.locator('#idcAnswer').text_content()
        # A valid segment-level draft may use an inner or outer single.
        tap('Start recording leg')
        page.evaluate("""()=>{
          const restored=clone(data);
          restored.idcCoachMemory.matchBook.draft.pending=[{actual:'I20',aim:'T20'},{actual:'L1',aim:null}];
          applyRestoredData(validateRestore(JSON.stringify(restored)));
        }""")
        page.reload()
        page.wait_for_function(ready)
        page.locator('#navTechnique').click()
        page.locator('#matchPractice summary').click()
        box.get_by_role('heading',name='480 left',exact=True).wait_for(state='visible')
        tap('S20')
        box.get_by_role('heading',name='460 left',exact=True).wait_for(state='visible')
        assert not errors,errors
        print('Dev61: short practice, keypad reset, fresh backups, invalid round and Undo protection, mixed leg history and Coach refresh passed',flush=True)
    finally:
        ctx.close()
