import {SEGMENTS,visit} from './engine/engine.mjs';
import {emptyBook,readLeg,readVisit,opportunities,matchingResults,savedLegs} from './match-practice.mjs';

export function installMatchPractice({read,change,mayThrow,route}) {
  const $=id=>document.getElementById(id);
  const box=$('matchPracticeBody'), message=$('matchMessage');
  let mode='total', selectedId=null, spotKey='';
  const node=(tag,text)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;return e;};
  const line=(p,text)=>p.appendChild(node('p',text));
  const title=(p,text)=>p.appendChild(node('h3',text));
  function button(p,label,fn,secondary=false) {
    const b=node('button',label);b.type='button';b.className=secondary?'secondary':'primary';
    b.onclick=()=>{try{message.textContent='';fn();}catch(e){message.textContent=e.message;}};p.append(b);return b;
  }
  function choose(p,label,items,value) {
    const l=node('label',label), s=node('select');
    for(const [v,t] of items) {const o=node('option',t);o.value=v;s.append(o);}
    if(value!=null)s.value=value;l.append(s);p.append(l);return s;
  }
  function commit(op,fields={}) {
    change({op,...fields}); render();
  }
  const segmentLabel=s=>s==='50'?'Bull 50':s==='25'?'Outer 25':s==='MISS'?'Miss':s;
  function dartPad(p,play,includeAim) {
    let aim=null;
    if(includeAim) aim=choose(p,'Intended target (optional)',[['','Unknown'],...SEGMENTS.map(s=>[s,segmentLabel(s)])],'');
    const group=node('div');group.className='matchRings';p.append(group);
    const grid=node('div');grid.className='matchNumbers';p.append(grid);
    let ring='S';
    const rings=['S','D','T'].map((s,i)=>button(group,['Single','Double','Treble'][i],()=>{ring=s;paint();},true));
    const paint=()=>{rings.forEach((b,i)=>b.setAttribute('aria-pressed',String('SDT'[i]===ring)));
      for(const [i,b] of [...grid.children].entries()) b.setAttribute('aria-label',ring+(i+1));};
    for(let n=1;n<=20;n++) button(grid,String(n),()=>play(ring+n,aim?.value||null));
    paint();
    const other=node('div');other.className='matchRings';p.append(other);
    for(const s of ['MISS','25','50']) button(other,segmentLabel(s),()=>play(s,aim?.value||null),true);
  }
  function renderCapture(p,book) {
    const d=book.draft;
    if(!d) {
      const start=choose(p,'Starting score',[501,301,101,201,701].map(n=>[n,n]),501);
      const context=choose(p,'Where are you playing?',[['competition','League or competition'],['practice','Practice leg']],'competition');
      button(p,'Start recording leg',()=>{mode='total';commit('start-leg',{id:crypto.randomUUID(),start:Number(start.value),context:context.value});});
      return;
    }
    const {remaining,darts}=readLeg(d);
    // A restored draft can distinguish outer and inner singles (L20/I20).
    // Use the same board conversion for display and for the saved visit.
    const current=d.pending.length?readVisit(remaining,{
      darts:d.pending.map(e=>e.actual),aims:d.pending.map(e=>e.aim)
    }):null;
    title(p,(current?.remaining??remaining)+' left');
    line(p,'Your '+d.start+' leg · '+(d.context==='competition'?'Competition':'Practice')+' · '+(darts+d.pending.length)+' darts recorded');
    if(d.pending.length) line(p,'This visit · '+d.pending.map(e=>segmentLabel(e.actual)).join(' · '));
    if(remaining) {
      const bar=node('div');bar.className='matchRings';p.append(bar);
      for(const [v,label] of [['total','Visit total'],['dart','Dart by dart']]) {
        const b=button(bar,label,()=>{mode=v;render();},true);b.disabled=v==='total' && !!d.pending.length;
        b.setAttribute('aria-pressed',String((d.pending.length?'dart':mode)===v));
      }
      if(mode==='dart'||d.pending.length) {
        line(p,'Tap where dart '+(d.pending.length+1)+' landed.');
        dartPad(p,(actual,aim)=>commit('dart',{actual,aim}),true);
      } else {
        const label=node('label','Visit score'), input=node('input');
        input.type='text';input.inputMode='numeric';input.pattern='[0-9]*';input.maxLength=3;label.append(input);p.append(label);
        const total=()=>{if(!/^\d{1,3}$/.test(input.value))throw Error('Enter the visit score.');return Number(input.value);};
        const record=()=>commit('visit',{row:{kind:'total',total:total(),used:3}});
        button(p,'Record visit',record);
        input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();try{message.textContent='';record();}catch(err){message.textContent=err.message;}}};
        if(remaining<=181) {
          const used=choose(p,'Darts thrown on a finish or bust',[[1,'1 dart'],[2,'2 darts'],[3,'3 darts']],3);
          const row=node('div');row.className='matchRings';p.append(row);
          button(row,'Finished on a double',()=>commit('visit',{row:{kind:'finish',total:remaining,used:Number(used.value)}}));
          button(row,'Bust',()=>commit('visit',{row:{kind:'bust',used:Number(used.value)}}),true);
        }
      }
    }
    if(d.pending.length||d.visits.length) button(p,'Undo last entry',()=>commit('undo'),true);
    if(!d.pending.length && d.visits.length) button(p,remaining?'Save leg · opponent finished':'Save completed leg',()=>{
      selectedId=d.id;spotKey='';commit('save-leg');message.textContent='Leg saved.';
    });
    button(p,'Discard leg',()=>{if(confirm('Discard this unfinished leg?'))commit('discard-leg');},true);
  }
  function renderHistory(p,book,ordered) {
    if(!ordered.length) return;
    title(p,'Finishes from your legs');
    let leg=ordered.find(l=>l.id===selectedId)||ordered[0];
    const selected=ordered.indexOf(leg);
    const which=choose(p,'Saved leg',ordered.map((l,i)=>[i,l.day+' · '+l.start+' · '+l.context+' · leg '+(ordered.length-i)]),selected);
    which.onchange=()=>{selectedId=ordered[Number(which.value)].id;spotKey='';render();};
    const spots=opportunities(leg);
    if(spots.length) {
      const key=o=>o.index+'-'+o.offset;
      const spot=spots.find(o=>key(o)===spotKey)||spots.find(o=>!o.finished && o.offset>0 && o.aim && o.aim!==o.actual)||spots.find(o=>!o.finished)||spots[0];
      const pick=choose(p,'Position to practise',spots.map(o=>[key(o),'Visit '+(o.index+1)+' · '+o.score+' with '+o.left+' dart'+(o.left===1?'':'s')+(o.actual?' after '+segmentLabel(o.actual):'')]),key(spot));
      pick.onchange=()=>{selectedId=leg.id;spotKey=pick.value;render();};
      if(spot.aim)line(p,'Aimed at '+spot.aim+' and hit '+segmentLabel(spot.actual)+'.');
      const attempts=book.rehearsals.filter(r=>r.score===spot.score && r.left===spot.left);
      const matches=matchingResults(ordered,leg.id,spot,book.captureOrder);
      line(p,'Rehearsal finishes · '+attempts.filter(r=>visit(r.score,r.darts).finished).length+'/'+attempts.length+
        '   |   Later '+leg.context+' visits from this position · '+matches.hits+'/'+matches.visits);
      if(!book.practice) button(p,'Practise this finish',()=>{if(!mayThrow())return; selectedId=leg.id;spotKey=key(spot);commit('rehearse',{score:spot.score,left:spot.left});$('rehearsalTitle')?.scrollIntoView({block:'center'});});
    } else line(p,'This leg has no recorded position with a legal finish.');
    button(p,'Remove saved leg',()=>{if(confirm('Remove this recorded match leg?'))commit('delete-leg',{id:leg.id});},true);
  }
  function render() {
    const {book=emptyBook(),legs=[]}=read();
    box.replaceChildren();
    renderCapture(box,book);
    if(book.practice) {
      const p=book.practice,r=visit(p.score,p.darts), left=p.left-r.used;
      title(box,'Finish practice · '+r.remaining+' left').id='rehearsalTitle';
      line(box,left+' dart'+(left===1?'':'s')+' available · '+route(r.remaining,left));
      dartPad(box,actual=>{if(!mayThrow())return;commit('practice-dart',{actual});
        const latest=read().book;
        if(!latest.practice)message.textContent=visit(p.score,[...p.darts,actual]).finished?'Practice finish recorded.':'Practice attempt recorded.';
      },false);
      if(p.darts.length)button(box,'Undo practice dart',()=>commit('practice-undo'),true);
      button(box,'End this attempt',()=>commit('end-practice'),true);
    }
    if(book.rehearsals.length && !book.practice) {
      const last=book.rehearsals.at(-1);
      line(box,'Last practice · '+last.score+' with '+last.left+' · '+last.darts.map(segmentLabel).join(' · '));
      button(box,'Repeat last finish',()=>{if(mayThrow())commit('rehearse',{score:last.score,left:last.left});},true);
      button(box,'Correct last practice dart',()=>commit('correct-practice'),true);
    }
    renderHistory(box,book,savedLegs(book,legs));
  }
  $('matchPractice').ontoggle=()=>{if($('matchPractice').open)render();};
  return ()=>{if($('matchPractice').open)render();};
}
