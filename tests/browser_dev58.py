"""Check that the player, Records and Coach see the same practice."""
def run_dev58_audit(browser):
    ctx=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    try:
        p=ctx.new_page()
        p.goto('http://127.0.0.1:8765/index.html')
        p.wait_for_function("idcWriter==='held' && !!window.IDCPolicy")
        p.locator('#idcWalkthroughSkip').click()
        p.evaluate("$('quickStartAverage').value='q20';startQuickFromAverage()")
        def start(name):
            p.evaluate("name=>{quickChoice=name;$('quickDuration').value='300';startQuickPlay();playExercise()}",name)
        def timeout():
            p.evaluate("session().activityStarted=Date.now()-301000;trainingTimer();nextExercise()")
        def end():
            p.evaluate("finishSession(false);finishView()")
        start('Staying Straight')
        p.evaluate("straightDart(3);undoGame();finishSession(false)")
        assert p.evaluate("data.games.length===0 && idcBoundary()===null")
        p.evaluate("finishView()")
        start('Bull Accuracy')
        timeout()
        assert p.evaluate("data.games.length===0 && idcBoundary()===null")
        p.evaluate("finishView()")
        start('Risk or Reward')
        p.evaluate("setRisk('risk');finishSession(false)")
        assert p.evaluate("data.games.length===0 && idcBoundary()===null")
        p.evaluate("finishView()")
        start('Staying Straight')
        p.evaluate("straightDart(3);straightDart(3);straightDart(3)")
        timeout()
        assert p.evaluate("data.games.length===1 && data.games[0].completion==='partial' && idcBoundary().kind==='quick'")
        p.evaluate("finishView();renderRecords()")
        assert p.evaluate("""()=>{const box=$('recordOverview');const count=label=>[...box.querySelectorAll('.kpi,.recordStat')].find(e=>e.textContent.includes(label)).querySelector('strong').textContent;
              return ['Career 180s','100+ visits','140+ visits'].every(label=>count(label)==='1')}""")
        archive=p.evaluate("idcRetentionNativeMonth(monthString(Date.now())).scoringMilestones")
        assert [archive[k] for k in ('total180','hundreds','oneForties')]==[1,1,1]
        start('Checkout Climb')
        initial=p.evaluate("activeGame.target")
        p.evaluate("""()=>{checkoutMiss();for(let i=0;i<35&&!data.games.some(g=>g.name==='Checkout Climb');i++){
           checkoutHit();chooseCheckoutDarts(pendingCheckoutDarts.possible[0]);confirmCheckoutDarts()}}""")
        end()
        assert p.evaluate("data.games.find(g=>g.name==='Checkout Climb').attemptLog[0].darts") == 2
        profile=p.evaluate("""async target=>{const {gameProfile}=await import('./game-profile.mjs');
          const host=window.IDCTrainingBridge.snapshot(),find=()=>gameProfile(host,dateKey()).checkout.find(x=>x.score===target);
          const known=find();for(const x of host.games.find(g=>g.name==='Checkout Climb').attemptLog)delete x.darts;
          return [known.meanDartsOnSuccess,find().meanDartsOnSuccess]}""",initial)
        assert profile==[2,None]
        start('Focused Checkouts')
        p.evaluate("""()=>{focusedMiss();focusedMiss();focusedMiss();
          for(let i=0;i<80&&!data.games.some(g=>g.name==='Focused Checkouts');i++){
            focusedHit();chooseCheckoutDarts(pendingCheckoutDarts.possible[0]);confirmCheckoutDarts()}}""")
        end()
        start('Target Mastery')
        p.evaluate("""()=>{currentExercise().mastery={mode:'checkout',band:'2–40'};activeGame=buildGame('Target Mastery');data.game=activeGame;
          for(const input of ['finish1','miss','finish2','miss','finish3'])dc23MasteryInput(input)}""")
        end()
        p.reload()
        p.wait_for_function("idcWriter==='held' && !!window.IDCPolicy")
        result=p.evaluate("""()=>{const rounds=data.games.filter(g=>['Focused Checkouts','Target Mastery'].includes(g.name)&&g.completion==='natural');
          const expected=rounds.flatMap(g=>g.attemptLog), ledger=dc35EvidenceLedger({games:[...rounds,...rounds]});
          const tally=ledger.checkout;return [rounds.length,expected.length,expected.filter(x=>x.hit===true||x.success===true).length,tally.rounds,tally.attempts,tally.hits]}""")
        assert result[:3]==result[3:] and result[0]==2, result
        print('Dev58: true visits, detailed and archived milestones, missed and finished checkouts, recorded darts, legacy unknowns, empty sessions, Undo, reload and feedback passed')
    finally:
        ctx.close()
