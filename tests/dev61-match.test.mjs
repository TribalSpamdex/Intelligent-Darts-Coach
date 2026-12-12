import test from 'node:test';
import assert from 'node:assert/strict';
import {readVisit,emptyBook,changeBook,savedLegs,validateBook} from '../site/match-practice.mjs';
import {assess,changeMemory,newMemory,validateMemory} from '../site/coach-memory.mjs';

const day='2026-12-12';
const total=n=>({kind:'total',total:n,used:3});
const host={sessions:[],games:[]};
function accepted(start,row){
  try {readVisit(start,row);return true;} catch {return false;}
}

test('match totals, busts and finishes agree with a separate board simulation for every leave through 182',()=>{
  // Enumerate the board independently. A miss scores zero, and a double
  // and a single with the same value can have different terminal outcomes.
  const board=[[0,false],[25,false],[50,true]];
  for(let n=1;n<=20;n++)board.push([n,false],[2*n,true],[3*n,false]);
  for(let start=2;start<=182;start++){
    let live=new Set([start]);
    for(let used=1;used<=3;used++){
      const next=new Set();
      let bust=false,finish=false;
      for(const left of live)for(const [points,double] of board){
        const rest=left-points;
        if(rest===0&&double)finish=true;
        else if(rest<2)bust=true;
        else next.add(rest);
      }
      assert.equal(accepted(start,{kind:'bust',used}),bust,'bust '+start+'/'+used);
      assert.equal(accepted(start,{kind:'finish',total:start,used}),finish,'finish '+start+'/'+used);
      live=next;
    }
    for(let n=0;n<=180;n++)assert.equal(accepted(start,total(n)),live.has(start-n),'total '+start+'/'+n);
  }
});

test('both match entry formats share one history and can be corrected from either screen',()=>{
  let memory=newMemory();
  const apply=(op,fields={})=>{memory=changeMemory(host,memory,day,'match-practice',{op,...fields})};
  const start=id=>apply('start-leg',{id,context:'competition',start:101});
  start('total');apply('visit',{row:total(60)});apply('save-leg');
  start('exact');apply('dart',{actual:'T17'});apply('dart',{actual:'50'});apply('save-leg');
  const restore=()=>validateMemory(JSON.parse(JSON.stringify(memory)));
  const history=()=>savedLegs(memory.matchBook,memory.state.legs).map(l=>l.id);
  const report=()=>assess(host,restore(),day).report.match;
  assert.deepEqual(history(),['exact','total']);
  assert.equal(report()[0].average,3*161/5);
  const duplicate=restore();
  duplicate.matchBook.legs[0].id='exact';
  assert.throws(()=>validateMemory(duplicate),/Duplicate/);
  apply('delete-leg',{id:'exact'});
  assert.deepEqual(history(),['total']);
  assert.equal(report()[0].average,60);
  memory=changeMemory(host,memory,day,'remove-leg',{id:'total'});
  assert.deepEqual(memory.matchBook.captureOrder,[]);
  assert.deepEqual(report(),[]);
  assert.throws(()=>apply('delete-leg',{id:'total'}));
});

test('damaged match visits and a dart beyond the leg limit cannot create a stuck draft',()=>{
  const draft={id:'long',start:701,day,context:'competition',visits:Array.from({length:100},()=>total(0)),pending:[]};
  const book={...emptyBook(),draft};
  assert.throws(()=>changeBook(book,{op:'dart',actual:'T20'},day),/100 visits/);
  assert.throws(()=>validateBook({...book,draft:{...draft,pending:[{actual:'S1',aim:null}]}}));
  assert.throws(()=>readVisit(501,{...total(90),darts:'T20'}));
  assert.throws(()=>readVisit(501,{darts:[['L20']],aims:[null]}));
  const saved=changeBook(book,{op:'save-leg'},day);
  assert.equal(saved.legs[0].visits.length,100);
  assert.equal(book.draft.pending.length,0);
});
