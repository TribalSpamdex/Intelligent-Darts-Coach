import {SEGMENTS, points, isDouble, visit} from './engine/engine.mjs';
import {dayValid} from './engine/context.mjs';
import {analyseLeg,canFinish} from './engine/match.mjs';
import {legalFinishCount} from './finish-validation.mjs';

const segments = ['MISS', ...SEGMENTS];
const canonical = s => typeof s === 'string' && /^[LI](?:[1-9]|1[0-9]|20)$/.test(s) ? 'S' + s.slice(1) : s;
const starts = [101, 201, 301, 501, 701];
const scores = [...new Set(segments.map(points))];
const sums = [new Set([0])];
for (let n = 1; n <= 3; n++) sums.push(new Set([...sums[n-1]].flatMap(a => scores.map(b => a+b))));
function check(ok, message) { if (!ok) throw Error(message); }
const validId = id => typeof id === 'string' && /^[a-zA-Z0-9-]{1,80}$/.test(id);
export const emptyBook = () => ({legs:[], draft:null, practice:null, rehearsals:[], captureOrder:[]});

// Both entry screens use the same chronological list, including mixed visits.
export function savedLegs(book, exact=[]) {
  const order=new Map((book?.captureOrder??[]).map((id,i)=>[id,i]));
  return [...exact,...(book?.legs??[])].reverse().sort((a,b)=>
    b.day.localeCompare(a.day)||(order.get(b.id)??-1)-(order.get(a.id)??-1));
}

export function readVisit(start, row) {
  check(Number.isInteger(start) && start >= 2, 'This leg is already finished.');
  if (row && Array.isArray(row.darts)) {
    check(row.darts.length >= 1 && row.darts.length <= 3 && Array.isArray(row.aims) && row.aims.length === row.darts.length &&
      row.darts.every(s => segments.includes(canonical(s))) &&
      row.aims.every(s => s === null || (segments.includes(canonical(s)) && s !== 'MISS')), 'Choose a valid segment for each dart.');
    const r = visit(start, row.darts.map(canonical));
    check(r.used === row.darts.length, 'The visit ended before the last entered dart.');
    return {...r, closed:r.finished || r.bust || r.used === 3};
  }
  check(row && !('darts' in row) && !('aims' in row), 'Invalid visit record.');
  const {kind, total, used} = row;
  check(Number.isInteger(used) && used >= 1 && used <= 3, 'Choose the number of darts thrown.');
  if (kind === 'bust') {
    // A bust either overscores, leaves one, or reaches zero on a non-double.
    check(scores.some(p => [...sums[used-1]].some(prior => prior <= start-2 &&
      (prior+p > start || prior+p === start-1 || (prior+p === start && segments.some(s => points(s) === p && !isDouble(s)))))), 'A bust is impossible in that many darts from this score.');
    return {remaining:start, used, bust:true, finished:false, closed:true};
  }
  check(Number.isInteger(total) && sums[used].has(total), 'Enter a possible visit total.');
  if (kind === 'finish') {
    check(total === start && legalFinishCount(start,used), 'That score cannot finish on a double in the selected darts.');
    return {remaining:0,used,bust:false,finished:true,closed:true};
  }
  check(kind === 'total' && used === 3 && start-total >= 2, 'Choose Finish or Bust for a visit that ends the leg or leaves less than two.');
  return {remaining:start-total,used,bust:false,finished:false,closed:true};
}

export function readLeg(leg) {
  check(leg && validId(leg.id) && dayValid(leg.day) && (leg.doubleIn===undefined||leg.doubleIn===false) && starts.includes(leg.start) &&
    ['competition','practice'].includes(leg.context) && Array.isArray(leg.visits) && leg.visits.length <= 100, 'Invalid captured leg.');
  let remaining=leg.start, darts=0;
  for (const row of leg.visits) {
    const r=readVisit(remaining,row);
    check(r.closed,'Finish this visit first.');
    remaining=r.remaining; darts+=r.used;
  }
  return {remaining,darts};
}

// Unknown dart paths in a visit total never generate mid-visit opportunities.
export function opportunities(leg) {
  let remaining=leg.start, opened=!leg.doubleIn;
  const out=[];
  for (const [index,row] of leg.visits.entries()) {
    const start=remaining;
    const result=row.darts ? visit(start,row.darts.map(canonical),{doubleIn:!!leg.doubleIn,opened}) : readVisit(start,row);
    for (let i=0;i<result.used;i++) {
      if (i && !row.darts) break;
      const prefix=i ? visit(start,row.darts.slice(0,i).map(canonical),{doubleIn:!!leg.doubleIn,opened}) : {remaining:start,opened};
      if (prefix.opened && legalFinishCount(prefix.remaining,3-i)) out.push({index,offset:i,score:prefix.remaining,left:3-i,
        finished:result.finished,actual:i?row.darts[i-1]:null,aim:i?row.aims[i-1]:null,start});
    }
    remaining=result.remaining; if (row.darts) opened=result.opened;
  }
  return out;
}

function checkPractice(p, completed=false) {
  check(p && dayValid(p.day) && legalFinishCount(p.score,p.left) && Array.isArray(p.darts) && p.darts.length <= p.left &&
    p.darts.every(s=>segments.includes(s)), 'Invalid finish practice.');
  const result=visit(p.score,p.darts);
  check(result.used===p.darts.length,'Darts recorded after this attempt ended.');
  check(completed === (result.bust || result.finished || result.used===p.left),'Invalid practice result.');
  return result;
}

export function validateBook(b) {
  check(b && Array.isArray(b.legs) && Array.isArray(b.rehearsals), 'Invalid match history.');
  const order=b.captureOrder??[];
  check(Array.isArray(order)&&order.every(validId)&&new Set(order).size===order.length,'Invalid match order.');
  const ids=new Set();
  for(const leg of b.legs) {
    const r=readLeg(leg);
    check(!ids.has(leg.id) && leg.visits.length && leg.result === (r.remaining?'lost':'won'), 'Invalid saved match.');
    ids.add(leg.id);
  }
  if(b.draft) {
    const r=readLeg(b.draft);
    check(!ids.has(b.draft.id) && Array.isArray(b.draft.pending),'Invalid match draft.');
    if(b.draft.pending.length) check(b.draft.visits.length<100 && !readVisit(r.remaining,splitDarts(b.draft.pending)).closed,'Completed visit left in draft.');
  }
  if(b.practice) checkPractice(b.practice);
  for(const p of b.rehearsals) checkPractice(p,true);
  return b;
}
const splitDarts = entries => ({darts:entries.map(e=>e.actual),aims:entries.map(e=>e.aim)});
export function changeBook(previous, command, day) {
  check(dayValid(day),'Invalid date.');
  const b=structuredClone(previous || emptyBook()), d=b.draft, p=b.practice;
  const {op}=command;
  if(op==='start-leg') {
    check(!d,'Finish or discard your current leg.');
    b.draft={id:command.id,day,start:command.start,context:command.context,visits:[],pending:[]};
  } else if(op==='discard-leg') {check(d,'No current leg.');b.draft=null;}
  else if(op==='delete-leg') {
    check(b.legs.some(l=>l.id===command.id),'Leg is no longer available.');
    b.legs=b.legs.filter(l=>l.id!==command.id);
    b.captureOrder=(b.captureOrder||[]).filter(id=>id!==command.id);
  } else if(['visit','dart','undo','save-leg'].includes(op)) {
    check(d,'Start a leg first.');
    const {remaining}=readLeg(d);
    if(op==='visit'||op==='dart') check(d.visits.length<100,'This leg has reached 100 visits. Undo the last entry or save the leg if your opponent finished.');
    if(op==='visit') {
      check(!d.pending.length,'Finish or undo the darts in this visit.');
      check(readVisit(remaining,command.row).closed,'Complete this visit.');
      d.visits.push(command.row);
    } else if(op==='dart') {
      d.pending.push({actual:command.actual,aim:command.aim??null});
      const row=splitDarts(d.pending), result=readVisit(remaining,row);
      if(result.closed) {d.visits.push(row);d.pending=[];}
    } else if(op==='undo') {
      if(d.pending.length) d.pending.pop();
      else {
        const row=d.visits.pop();
        if(row?.darts) d.pending=row.darts.slice(0,-1).map((actual,i)=>({actual,aim:row.aims[i]}));
      }
    } else {
      check(d.visits.length && !d.pending.length,'Complete or undo the current visit before saving.');
      const leg={id:d.id,day:d.day,start:d.start,context:d.context,visits:d.visits,result:remaining?'lost':'won'};
      b.legs.push(leg);(b.captureOrder??=[]).push(leg.id);b.draft=null;
    }
  } else if(op==='rehearse') {
    check(!p,'Finish or end the current practice attempt.');
    b.practice={day,score:command.score,left:command.left,darts:[]};
  } else if(op==='practice-dart') {
    check(p && segments.includes(command.actual),'Choose an actual practice dart.');
    p.darts.push(command.actual);
    const r=visit(p.score,p.darts);
    if(r.finished || r.bust || r.used===p.left) {b.rehearsals.push(p);b.practice=null;}
  } else if(op==='practice-undo') {check(p,'No active practice attempt.');p.darts.pop();}
  else if(op==='correct-practice') {
    check(!p && b.rehearsals.length,'No completed attempt to correct.');
    b.practice=b.rehearsals.pop();b.practice.darts.pop();
  } else if(op==='end-practice') {b.practice=null;}
  else throw Error('Unknown match action.');
  return validateBook(b);
}

export function matchingResults(legs, sourceId, spot, captureOrder=[]) {
  const source=legs.find(l=>l.id===sourceId);
  if(!source) return {hits:0,visits:0};
  const after=new Set(), index=captureOrder.indexOf(sourceId);
  if(index>=0)for(const id of captureOrder.slice(index+1))after.add(id);
  let hits=0,visits=0;
  for (const leg of legs) {
    // Only live capture establishes the order of two legs on the same day.
    if(leg.day<source.day || (leg.day===source.day && !after.has(leg.id)) || leg.context!==source.context || leg.start!==source.start || !!leg.doubleIn!==!!source.doubleIn || leg.result==='abandoned') continue;
    for(const o of opportunities(leg)) if(o.score===spot.score && o.left===spot.left) {hits+=Number(o.finished);visits++;}
  }
  return {hits,visits};
}
// Visit totals supply credited points and actual darts, but no per-dart intent.
export function capturedMatchRow(leg) {
  let remaining=leg.start, thrown=0, busts=0, checkoutVisits=0, checkoutWins=0;
  let firstNinePoints=0, firstNineDarts=0, unknownIntent=0;
  for (const [index,row] of leg.visits.entries()) {
    const result=readVisit(remaining,row);
    if (canFinish(remaining,true)) {
      checkoutVisits++;
      checkoutWins+=Number(result.finished);
    }
    if (index<3) {
      firstNinePoints+=remaining-result.remaining;
      firstNineDarts+=result.used;
    }
    thrown+=result.used;
    busts+=Number(result.bust);
    unknownIntent+=row.darts ? row.aims.filter(aim=>aim===null).length : result.used;
    remaining=result.remaining;
  }
  const points=leg.start-remaining;
  return {leg:{...leg,doubleIn:false},points,thrown,average:3*points/thrown,busts,
    firstNinePoints,firstNineDarts,checkoutVisits,checkoutWins,unknownIntent,finishAttempts:0,finishHits:0};
}
export function exactLeg(leg) {
  if(!leg.visits.every(row=>Array.isArray(row.darts))) return null;
  return analyseLeg({...leg,doubleIn:false}).leg;
}
