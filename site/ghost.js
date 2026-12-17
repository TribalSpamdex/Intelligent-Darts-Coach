/* IDC Ghost. All score entry, scheduling, recovery and coaching still run through Dev61. */
const glyphs={
 trend:'M3 18l6-7 4 3 8-10M15 4h6v6',
 pulse:'M2 12h5l3-8 4 16 3-8h5',
 share:'M5 10H3v11h18V10h-2M12 16V3m-4 4 4-4 4 4',
 book:'M12 5Q8 2 2 4v15q6-2 10 1 4-3 10-1V4q-6-2-10 1v15',
 refresh:'M20 10a8 8 0 0 0-14-4L3 9m0-5v5h5M4 14a8 8 0 0 0 14 4l3-3m0 5v-5h-5',
 save:'M4 15v5h16v-5M12 3v12m-4-4 4 4 4-4',
 restore:'M4 15v5h16v-5M12 15V3m-4 4 4-4 4 4',
 archive:'M3 4h18v4H3zM5 8v12h14V8m-9 4h4',
 trash:'M4 6h16m-14 0 1 15h10l1-15M9 6V3h6v3m-5 4v7m4-7v7',
 home:'M3 10 12 3l9 7v10H15v-7H9v7H3Z',
 clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
 train:'M19.7 10A8 8 0 1 1 14 4.3M15 12a3 3 0 1 1-3-3M12 12l6-6m0 0 3-.5-3.5 3.6-2.6.1.2-2.6L18.5 3z',
 play:'M9 7.5 16 12 9 16.5Z',
 quick:'M13 2 4 14h7l-1 8 10-13h-8z',
 progress:'M4 20v-6m5 6V9m6 11V5m5 15V2',
 records:'M6 4h12v4c0 4-2 7-6 7s-6-3-6-7zm0 2H2c0 5 2 6 5 6m11-6h4c0 5-2 6-5 6m-5 3v5m-4 0h8',
 chat:'M4 17a9 9 0 1 1 5 3l-6 1zM8 10h8m-8 4h5',
 score:'M3 5h18v15H3zM8 3v4m8-4v4M3 10h18m-13 5h.1m4 0h.1m4 0h.1',
 plan:'M9 6h11M9 12h11M9 18h11M4 6h.5M4 12h.5M4 18h.5',
 user:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M5 20a7 6 0 0 1 14 0',
 close:'m6 6 12 12M6 18 18 6',
 done:'m5 12 4.5 4.5L19 7',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
 calendar:'M3 6h18v15H3zM8 3v5m8-5v5M3 11h18',
 star:'M12 2.5 15 9l7 .7-5.1 5 1.3 7.1-6.2-3.5-6.2 3.5 1.3-7.1-5.1-5L9 9z',
 shuffle:'M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-3-3 3 3-3 3',
 down:'m6 9 6 6 6-6',
 dart:'M4 20 8 16m0 0 7-9 2 2-9 7zm7-9 1-4 5-1-1 6-3 1M8 7H4m4 4H2',
 mark:'M3 12a9 9 0 1 1 18 0 9 9 0 1 1-18 0m5 0a4 4 0 1 1 8 0 4 4 0 1 1-8 0M12 2v4m0 12v4M2 12h4m12 0h4',
};
function ico(k){return '<svg class="gh-ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+glyphs[k]+'"/></svg>'}
document.querySelectorAll('[data-ico]').forEach(b=>b.insertAdjacentHTML('afterbegin',ico(b.dataset.ico)));
const gNav=document.querySelector('nav');
[...gNav.children].forEach((b,i)=>{b.querySelector('.navIcon').innerHTML=ico(['home','train','quick','progress','records','chat'][i]);if(i===2)b.querySelector('span:last-child').textContent='Quick Play'});

const dQuarter=(t,opts)=>new Date(t).toLocaleDateString('en-GB',opts);
const gDay=n=>{const d=new Date();d.setDate(d.getDate()+n);return d};
const ghRecent=()=>dcHomeSessionHistory(data.sessions);
const ghMin=n=>{n=Math.round(n);return n>=60?Math.floor(n/60)+'h'+(n%60?' '+n%60+'m':''):n+' min'};
const ghStarred=()=>{try{const prefs=JSON.parse(localStorage.getItem('IDC:quick-pins:v1'));if(Array.isArray(prefs))return prefs.filter(n=>QUICK_GAMES.includes(n)&&dcGameEligible(n)).slice(0,3)}catch{}return ['Scoring Challenge','Doubles Survival','Bull Accuracy']};
const ghCategory=n=>dc28GameCategory(n)||'mastery';
const ghArt=window.ghArt=n=>({scoring:'macro',checkout:'double',doubles:'double',bull:'bull',mastery:'hero'}[ghCategory(n)]||'hero');
const ghOpen=()=>{if(!$('ghSheet').open)$('ghSheet').showModal();$('ghSheet').scrollTop=0};
function ghSheet(title,html){
 $('ghSheetContent').innerHTML='<div class="gh-line"><h2 id="ghTitle">'+esc(title)+'</h2><button aria-label="Close" onclick="$(\'ghSheet\').close()">'+ico('close')+'</button></div>'+html;ghOpen();
}
function ghName(){
 try{return (localStorage.getItem('IDC:greeting:v1')||'').trim().slice(0,24)}catch{return ''}
}
function ghSavePref(key,value){
 try{
  if(value)localStorage.setItem(key,value);else localStorage.removeItem(key);
  return true;
 }catch{
  ghSheet('Couldn’t save preference','<p>Check the available storage on this device and try again. Your training data has not been changed.</p>');
  return false;
 }
}
function ghostProfile(){
 ghSheet('My profile','<form id="ghProfileForm"><label for="ghName">First name (optional)</label><input id="ghName" maxlength="24" type="text" autocomplete="given-name" placeholder="Your name"><p>Used for your greeting on this device. Leave blank to remove it.</p><button type="submit" class="primary">Save</button></form><button class="gh-secondary" onclick="$(\'ghSheet\').close();show(\'settings\')">Settings &amp; backups</button>');
 $('ghName').value=ghName();
 $('ghProfileForm').onsubmit=e=>{
  e.preventDefault();if(!ghSavePref('IDC:greeting:v1',$('ghName').value.trim()))return;
  $('ghSheet').close();ghostHome();
 };
}
function ghSituation(){
 const today=new Date().getDay(),s=session(),needs=!s&&assessmentDue(),scheduled=data.days.includes(today),
 done=data.sessions.some(x=>x.date===dateKey()&&!x.extra&&x.completed&&!x.quick),extra=!scheduled||done;
 let mode=extra?done?'Session complete':'Rest day':'Today’s session',focus=focusForDay(extra),act=extra?'Extra session':'Start session';
 let name=({scoring:'Scoring',doubles:'Doubles',checkout:'Checkout',accuracy:'Accuracy',pressure:'Pressure'})[focus]||'Skills';
 if(s){mode=s.quick?'Quick Play':'In progress';act='Resume';name=s.plan?.[s.index]?.name||"Practice"}
 else if(needs){mode='Player setup';name=eligibleForStartChoice()?'Get started':'Assessment';act=eligibleForStartChoice()?'Set my level':'Continue'}
 return {s,needs,extra,mode,act,name};
}
function ghStart(){
 const g=ghSituation();if(g.needs||g.s)show('train');else beginTraining(g.extra);
}
function ghDetails(){
 const g=ghSituation();
 if(g.s){show('train');return}
 if(g.needs){show('train');return}
 const plan=generateSession(g.extra,false,true);
 const html=plan.map((p,i)=>'<div class="gh-drill"><span>'+String(i+1).padStart(2,'0')+'</span><strong>'+esc(p.name)+'</strong><small>'+(p.mode==='benchmark'?'60 darts':p.name==='Warm-up'?ghMin(p.seconds/60):p.application?'Match play':p.name==='Review'?'Review':'Drill')+'</small></div>').join('');
 ghSheet('Session preview','<p>Coach sets the final drills when you start and adjusts the timings after warm-up.</p>'+html+'<button class="primary" onclick="$(\'ghSheet\').close();ghStart()">'+g.act+'</button><button class="gh-secondary" onclick="$(\'ghSheet\').close();ghShort()">Choose a shorter practice</button>');
}
// One interactive week, shared between the phone header and the wide summary.
const ghPhone=matchMedia('(max-width:665px)');
function ghPlaceCalendar(){
 const days=$('ghDays');
 if(ghPhone.matches)document.querySelector('.gh-intro').after(days);
 else $('ghSummary').before(days);
 days.hidden=!ghPhone.matches&&$('ghSummary').hidden;
}
ghPhone.addEventListener('change',ghPlaceCalendar);
ghPlaceCalendar();
function ghSessionText(g){
 const fact=g.s?'Drill '+(g.s.index+1)+' of '+g.s.plan.length:g.extra?'Extra practice':'Coached';
 return g.needs?'Assessment or Quick Start':ico('clock')+(g.s?fmt(sessionRemaining())+' left':'60 min')+'<i></i>'+ico('dart')+fact;
}
function ghostHome(){
 const g=ghSituation(),hour=new Date().getHours();
 $('ghDate').textContent=dQuarter(new Date(),{weekday:'long',day:'numeric',month:'long'});
 $('ghHello').textContent='Good '+(hour<12?'morning':hour<17?'afternoon':'evening')+(ghName()?', '+ghName():'');
 $('ghMode').textContent=g.mode;
 $('homeHeading').textContent=g.name;
 $('homeHeading').classList.toggle('gh-long',!!g.s||g.needs);
 $('ghDetails').innerHTML=ghSessionText(g);
 $('ghActions').innerHTML='<button class="gh-start" onclick="ghStart()">'+ico('play')+g.act+'</button>'+(!g.s&&!g.needs?'<button class="gh-plan" aria-label="Session plan" onclick="ghDetails()">'+ico('plan')+'<span>Plan</span></button>':'');
 ghRenderForm();ghRenderWeek();ghRenderFavs();
}
let ghRange=7;
function ghToggleRange(){ghRange=ghRange===7?30:7;ghRenderForm()}
function ghRenderForm(){
 $('ghRange').textContent=ghRange+' days';
 $('ghRange').setAttribute('aria-label','Showing '+ghRange+' days. Switch to '+(ghRange===7?30:7)+' days');
 const cutoff=dateKey(gDay(1-ghRange)),before=dateKey(gDay(1-2*ghRange));
 const all=dcRecordHistory(data.games,Date.now(),['natural']).rows
 .filter(g=>g.name==='Scoring Challenge'&&g.visits===10&&Array.isArray(g.scores)&&g.scores.length===10&&g.scores.every(validVisit))
 .map(g=>({t:gameTime(g),v:g.scores.reduce((a,b)=>a+b,0)/10})).sort((a,b)=>a.t-b.t);
 const rounds=all.filter(q=>dateKey(q.t)>=cutoff),prev=all.filter(q=>dateKey(q.t)<cutoff&&dateKey(q.t)>=before);
 const average=a=>a.reduce((n,v)=>n+v.v,0)/a.length;
 const box=$('ghChart');
 if(!rounds.length){
  box.innerHTML='<p>Complete 10 visits in Scoring Challenge to see your three-dart average.</p><button class="gh-link" onclick="ghLaunch(QUICK_GAMES.indexOf(&quot;Scoring Challenge&quot;))">'+ico('play')+'Scoring Challenge</button>';return
 }
 const avg=average(rounds),delta=prev.length?avg-average(prev):null;
 let byDay=new Map();for(const r of rounds){let k=dateKey(r.t);if(!byDay.has(k))byDay.set(k,[]);byDay.get(k).push(r)}
 let points=[...byDay.values()].map(rs=>({v:average(rs),t:rs[0].t})),values=points.map(p=>p.v);
 const mx=Math.max(...values),mn=Math.min(...values),span=Math.max(3,mx-mn);
 const xy=points.map((q,i)=>[points.length===1?150:6+i*288/(points.length-1),14+(mx-q.v)*68/span]);
 let path='M'+xy[0].join(' ');
 for(let i=1;i<xy.length;i++){let [x,y]=xy[i-1],[u,v]=xy[i];path+=' C'+(x+(u-x)*.4)+' '+y+' '+(u-(u-x)*.4)+' '+v+' '+u+' '+v}
 const last=xy.at(-1),fmtDay=t=>dQuarter(t,{day:'numeric',month:'short'});
 const grid=[16,50,84].map(y=>'<path d="M0 '+y+'H300" stroke="#ffffff1c" stroke-dasharray="3 4"/>').join('');
 const graph='<svg class="gh-trend" aria-label="Daily scoring averages" viewBox="0 0 300 98" preserveAspectRatio="none"><defs><linearGradient id="fillArea" x1="0" y1="0" x2="0" y2="1"><stop stop-color="var(--mint)" stop-opacity=".30"/><stop offset="1" stop-color="var(--mint)" stop-opacity="0"/></linearGradient></defs>'+grid+'<path d="'+path+' L'+last[0]+' 98H'+xy[0][0]+'Z" fill="url(#fillArea)"/><path d="'+path+'" stroke="var(--mint)" stroke-linejoin="round" stroke-linecap="round" fill="none" stroke-width="2.6" vector-effect="non-scaling-stroke"/><circle cx="'+last[0]+'" cy="'+last[1]+'" r="7" fill="#40dda53b"/><circle cx="'+last[0]+'" cy="'+last[1]+'" r="3.5" fill="var(--mint)" stroke="#092721"/></svg>';
 const change=delta===null?'':'<span class="gh-delta '+(delta<0?'negative':'')+'">'+(delta>0?'+':'')+delta.toFixed(1)+'</span>';
 box.innerHTML='<button id="ghGraph" aria-label="View scoring rounds"><div class="gh-numbers"><b>'+avg.toFixed(1)+'</b>'+change+'</div><span>3-dart average</span>'+graph+'<div class="gh-line"><small>'+fmtDay(points[0].t)+'</small><small>'+(points.length>1?fmtDay(points.at(-1).t):'1 day')+'</small></div></button>';
 $('ghGraph').onclick=()=>ghSheet('Scoring form','<p>Scoring Challenge · '+rounds.length+(rounds.length===1?' completed round':' completed rounds')+' · '+rounds.length*30+' darts</p><p>Each point is a day of practice. Your three-dart average was <strong>'+avg.toFixed(1)+'</strong>'+(prev.length?' over the last '+ghRange+' days and '+average(prev).toFixed(1)+' over the previous '+ghRange+' days.':'.')+'</p>'+[...byDay.values()].reverse().map(rs=>'<div class="gh-drill"><strong>'+fmtDay(rs[0].t)+'</strong><small>'+rs.length*10+' visits</small><b>'+average(rs).toFixed(1)+'</b></div>').join('')+'<button class="primary" onclick="$(\'ghSheet\').close();show(\'progress\')">View progress</button>');
}
function ghTogglePeriod(){
 const lifetime=$('homeHighlights').hidden;
 $('ghDays').hidden=lifetime&&!ghPhone.matches;
 $('ghSummary').hidden=lifetime;
 $('homeHighlights').hidden=!lifetime;
 $('ghPeriod').querySelector('span').textContent=lifetime?'All time':'This week';
 $('ghPeriod').setAttribute('aria-label',lifetime?'All time. Show this week':'This week. Show all time');
}
function ghRenderWeek(){
 const back=(new Date().getDay()+6)%7,rows=ghRecent().filter(s=>s.date>=dateKey(gDay(-back)));
 const ds=Array.from({length:7},(_,i)=>gDay(i-back));
 $('ghDays').innerHTML=ds.map((t,i)=>{
  const has=rows.some(s=>s.date===dateKey(t)&&s.completed);
  const due=data.days.includes(t.getDay());
  const state=has?'practised':due?'training day':'rest day';
  return '<button class="'+(has?'gh-trained ':due?'gh-due ':'')+(i===back?'gh-today':'')+'" '+(i===back?'aria-current="date" ':'')+'aria-label="'+dQuarter(t,{weekday:'long',day:'numeric',month:'long'})+', '+state+'"><span>'+dQuarter(t,{weekday:'short'}).slice(0,3)+'</span><b>'+t.getDate()+'</b><i>'+(has?ico('done'):'')+'</i></button>';
 }).join('');
 [...$('ghDays').children].forEach((b,i)=>b.onclick=()=>{
   const t=ds[i],list=rows.filter(s=>s.date===dateKey(t));
   ghSheet(dQuarter(t,{weekday:'long',day:'numeric',month:'short'}),'<p>'+(data.days.includes(t.getDay())?'Scheduled training day':'Planned rest day')+'</p>'+(list.length?list.map(s=>'<div class="gh-drill"><strong>'+esc(s.quick?s.quickGame||'Quick Play':s.extra?'Extra practice':'Training')+'</strong><small>'+(s.completed?'Complete':'Ended early')+'</small><b>'+ghMin(s.minutes||0)+'</b></div>').join(''):i<=back?'<p>No practice recorded.</p>':'')+'<button class="gh-secondary" onclick="$(\'ghSheet\').close();show(\'settings\');$(\'ghSchedule\').open=true;$(\'ghSchedule\').scrollIntoView({block:\'center\'})">Training days</button>')
 });
 const completed=rows.filter(s=>s.completed).length,minutes=rows.reduce((n,x)=>n+Number(x.minutes||0),0),max=dcRecordHistory(data.games).rows.filter(g=>dateKey(gameTime(g))>=dateKey(ds[0])).reduce((v,g)=>v+num(g.oneEighties),0);
 $('ghSummary').innerHTML=[[completed,'Sessions','train'],[ghMin(minutes),'Practice','clock'],[max,'180s','dart']].map(([n,label,icon])=>'<div><small>'+ico(icon)+label+'</small><strong>'+n+'</strong></div>').join('');
}
function ghLaunch(i){if(session()||assessmentDue()){show('train');return}chooseQuick(QUICK_GAMES[i])}
function ghRenderFavs(){
 const names=[...new Set(ghStarred())].filter(n=>QUICK_GAMES.includes(n)&&dcGameEligible(n)).slice(0,3);
 $('ghFaves').innerHTML=names.map(n=>'<button style="--pic:var(--'+ghArt(n)+')" onclick="ghLaunch('+QUICK_GAMES.indexOf(n)+')"><span>'+esc(n)+'</span>'+ico('play')+'</button>').join('');
 for(let i=names.length;i<3;i++)$('ghFaves').insertAdjacentHTML('beforeend','<button class="gh-add" onclick="ghAll()"><span>Pin a game</span>'+ico('star')+'</button>');
}
const gShelf=document.createElement('div');gShelf.id='ghShelf';
const qs=[$('quickGames').closest('.card'),$('casual'),$('quickHistory').closest('.card')];
document.querySelector('.gh-filter').before(gShelf);
function ghShelf(idx){
 qs.forEach((n,i)=>n.hidden=idx!==i);
 document.querySelector('.gh-filter').hidden=idx!==0;
 $('randomQuickButton').hidden=idx!==0;
 [...gShelf.children].forEach((b,i)=>b.setAttribute('aria-pressed',i===idx?'true':'false'));
}
['Games','Casual','History'].forEach((name,i)=>{const b=document.createElement('button');b.onclick=()=>ghShelf(i);b.textContent=name;gShelf.append(b)});
ghShelf(0);
let ghFilter='All';
function ghAll(){ghShelf(0);ghFilter='All';$('ghSearch').value='';show('quick')}
function ghFilterGames(){
 const pinned=ghStarred(),search=$('ghSearch').value.trim().toLowerCase(),items=QUICK_GAMES.filter(dcGameEligible);
 const cats=['All','Pinned','Scoring','Doubles','Checkout','Bull','Mastery'];
 const tabs=$('ghChips');
 if(!tabs.childElementCount)cats.forEach(name=>{
  const b=document.createElement('button');b.textContent=name;b.onclick=()=>{ghFilter=name;ghFilterGames()};tabs.append(b);
 });
 [...tabs.children].forEach(b=>b.setAttribute('aria-pressed',b.textContent===ghFilter));
 $('quickGames').innerHTML=items.filter(n=>n.toLowerCase().includes(search)&&(ghFilter==='All'||(ghFilter==='Pinned'?pinned.includes(n):ghCategory(n)===ghFilter.toLowerCase()))).map(n=>{
   const i=QUICK_GAMES.indexOf(n),pin=pinned.includes(n),cat=ghCategory(n);
   return '<div class="gh-game"><button aria-label="'+esc(n)+'" onclick="ghLaunch('+i+')"><span class="gh-thumb" style="--pic:var(--'+ghArt(n)+')"></span><span>'+esc(n)+'<small>'+cat+'</small></span></button><button class="gh-pin" aria-pressed="'+pin+'" aria-label="'+(pin?'Unpin ':'Pin ')+esc(n)+'" onclick="ghPin('+i+')">'+ico('star')+'</button></div>';
 }).join('');
 $('ghNoGames').hidden=!!$('quickGames').children.length;
 $('ghNoGames').textContent=ghFilter==='Pinned'&&!search?'Tap the stars beside your favourite games to pin up to three here.':'No games match this filter.';
 $('quickIntro').textContent=assessmentDue()?'Set your level in Train to start a game.':session()?'Go to Train to resume your session.':'Star up to three games for your home screen.';
}
function ghPin(i){
 const n=QUICK_GAMES[i],pins=ghStarred(),add=!pins.includes(n);
 if(add&&pins.length>=3){
   ghSheet('Replace a shortcut','<p>Choose the game to replace with '+esc(n)+'.</p>'+pins.map((item,x)=>'<button class="gh-secondary" onclick="ghReplace('+x+','+i+')">'+esc(item)+'</button>').join(''));return
 }
 if(ghSavePref('IDC:quick-pins:v1',JSON.stringify(add?[...pins,n]:pins.filter(x=>x!==n))))ghFilterGames()
}
function ghReplace(x,i){
 const pins=ghStarred();pins[x]=QUICK_GAMES[i];if(!ghSavePref('IDC:quick-pins:v1',JSON.stringify(pins)))return;$('ghSheet').close();ghFilterGames();
}
function ghMatch(){show('technique');$('matchPractice').open=true;$('matchPractice').scrollIntoView({block:'start'})}
function ghAsk(){show('technique');$('idcQuestion').focus()}
function ghShort(){show('train');if(!session()&&!assessmentDue()){$('shortCoach').open=true;$('shortCoach').scrollIntoView({block:'center'})}}
/* Keep detailed evidence, coaching and support available while prioritising the
   controls people use mid-practice. */
$('ghAskBox').append(document.querySelector('label[for=idcQuestion]'),$('idcQuestion'),$('idcAsk'),$('idcAnswer'));
$('idcQuestion').addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();$('idcAsk').click()}});
$('idcCoach').insertBefore($('idcReport'),$('matchPractice'));
$('idcExample').classList.add('secondary');
$('ghAskBox').querySelector('label').innerHTML=ico('chat')+'Ask Coach';
$('idcAsk').textContent='Ask';
$('idcAsk').setAttribute('aria-label','Ask Coach');
const ghCoachMenu=document.createElement('div');
ghCoachMenu.className='gh-plate gh-coach-menu';
const ghTopics=[...$('idcCoach').querySelectorAll(':scope > details:not(#matchPractice)')];
if(ghTopics.length){
 ghTopics[0].before(ghCoachMenu);
 ghCoachMenu.append(...ghTopics);
}
$('idcReview').textContent='My performance';
$('idcExample').textContent='Example review';

$('ghTrain').innerHTML='<h2>Train</h2>';
const planBox=document.createElement('div');
planBox.id='ghBlock';planBox.className='card';
planBox.innerHTML='<h2>'+ico('calendar')+'Training block</h2><div class="progress"></div>';
planBox.insertBefore($('blockStatus'),planBox.lastElementChild);
planBox.querySelector('.progress').append($('blockBar'));planBox.append($('blockInfo'));
$('trainIdle').append(planBox);
function ghTrainingView(){
 const g=ghSituation(),visible=!g.s&&!g.needs&&$('sessionFinished').classList.contains('hidden');
 $('ghTrain').hidden=!visible;
 $('coach61Briefing').hidden=!visible;
 if(!visible)return;coach61Briefing();
 $('ghFocus').innerHTML='<div class="gh-kicker"><i class="slashes"></i>'+g.mode+'</div><h2>'+esc(g.name)+'</h2><p>'+ghSessionText(g)+'</p>';
 $('ghBegin').querySelector('span').textContent=g.act;
}
function ghProgress(){
 const groups=['Overview','Skills','Reports','History'];
 document.querySelectorAll('#progress > .card').forEach(c=>{
  const heading=c.querySelector('h2')?.textContent||'';
  const i=c.querySelector('#historyToggle')||/historical|Evidence|Measurements/i.test(heading)||c.id==='dc76Research'?3:/Skill|Trends|Mastery|Singles/i.test(heading)?1:/Report|Review|Blocks/i.test(heading)?2:0;
  c.classList.toggle('gh-off',i!==ghProgressGroup)
 });
 $('ghProgressTabs').innerHTML=groups.map((n,i)=>'<button aria-pressed="'+(i===ghProgressGroup)+'" onclick="ghProgressGroup='+i+';ghProgress()">'+n+'</button>').join('');
}
let ghProgressGroup=0;
function ghSyncView(){
 if(currentTab==='train')ghTrainingView();
 if(currentTab==='progress')ghProgress();
 if(currentTab==='quick'){if(window.casualGames?.inspect?.().state&&!window.casualGames.inspect().state.finished)ghShelf(1)}
 document.body.dataset.view=currentTab;
 for(const b of gNav.children){if(b.classList.contains('selected'))b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')}
}
window.addEventListener('idc-view-changed',ghSyncView);
ghSyncView();

ghostHome();
