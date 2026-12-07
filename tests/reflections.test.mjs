import test from 'node:test';
import assert from 'node:assert/strict';
import {validateReflections,saveReflection,questionFor,reflectionInsights,key} from '../site/reflections.mjs';
import {recordReflection,removeReflection,newMemory,validateMemory,memorySummary,assess} from '../site/coach-memory.mjs';
import {gameProfile} from '../site/game-profile.mjs';
const day='2026-11-15',now=Date.parse(day+'T12:00:00Z'),empty=()=>({sessions:[],games:[],assessmentHistory:[],bigSingles:[]});
const boundary=(id='1',date=day,index=0)=>({kind:'exercise',sessionId:id,index,name:'Doubles Streak',at:Date.parse(date+'T10:00:00Z'),day:date,quick:false});
test('contextual questions occur only at eligible exercise/session boundaries; skip never counts as evidence',()=>{const b=boundary();assert.equal(questionFor(null),null);assert.equal(questionFor({...b,quick:true}),null);assert.equal(questionFor({...b,name:'Warm-up'}),null);assert.ok(questionFor(b).question.includes('Doubles Streak'));const rows=saveReflection([],b,'skip','discard me');assert.equal(rows[0].note,'');assert.equal(questionFor(b,rows).saved.answer,'skip');assert.equal(reflectionInsights(rows,{sessions:[{id:1,date:day,quick:false,activities:[{exerciseIndex:0,name:b.name}]}]},day).count,0);assert.throws(()=>saveReflection([],{...b,quick:true},'aim'))});
test('session question follows a relevant exercise observation, duplicates replace not multiply',()=>{const b=boundary(),rows=saveReflection([],b,'timing'),s={...b,kind:'session',index:null,name:'Training session'};assert.ok(questionFor(s,rows).question.includes('Doubles Streak'));assert.equal(saveReflection(rows,b,'fatigue').length,1);assert.throws(()=>validateReflections([...rows,...rows]));assert.throws(()=>saveReflection([],b,'invented'));assert.throws(()=>saveReflection([],b,'other','x'.repeat(301)))});
test('reflections stay subjective and must correspond to saved training; repeated concerns require separate days',()=>{const a=boundary('1','2026-11-13'),b=boundary('2','2026-11-14'),c=boundary('1','2026-11-13',1),rows=[a,b,c].reduce((r,o)=>saveReflection(r,o,'timing'),[]);const h=empty();h.sessions=[{id:1,date:a.day,quick:false,activities:[{exerciseIndex:0,name:a.name},{exerciseIndex:1,name:c.name}]}];assert.equal(reflectionInsights(rows,h,day).repeated.length,0);h.sessions.push({id:2,date:b.day,quick:false,activities:[{exerciseIndex:0,name:b.name}]});assert.equal(reflectionInsights(rows,h,day).repeated[0].days,2);let m=newMemory();for(const o of [a,b,c])m=recordReflection(m,o,'timing');const x=assess(h,m,day,now);assert.equal(x.report.decision,'balanced');assert.equal(x.state.observations.length,0);assert.equal(x.reflectionReview.repeated[0].topic,'timing');assert.equal(memorySummary(validateMemory(JSON.parse(JSON.stringify(m)))).reflections.length,3);assert.equal(memorySummary(removeReflection(m,key(a))).reflections.length,2);assert.equal(memorySummary({...m,reflections:undefined}).reflections.length,0)});
test('native Checkout Climb log uses target/hit and never invents darts used for success',()=>{const h=empty();h.games=[{name:'Checkout Climb',at:now-1,day,quick:false,completion:'natural',success:1,fail:1,attemptLog:[{target:80,hit:1},{target:80,hit:0}]}];let x=gameProfile(h,day,now).checkout[0];assert.equal(x.score,80);assert.equal(x.attempts,2);assert.equal(x.hits,1);assert.equal(x.meanDartsOnSuccess,null);h.games[0].attemptLog[0].target=169;assert.equal(gameProfile(h,day,now).checkout.length,0)});

test('Quick Play feedback belongs to the saved game and never becomes a measured outcome',()=>{
 const b={...boundary(),kind:'quick',quick:true,index:null,name:'101 Sprint'},h=empty();
 const session={id:1,quick:true,date:b.day,end:b.at,quickGame:b.name};
 const memory=recordReflection(newMemory(),b,'pressure','Rushed the finish');
 assert.equal(questionFor(b).question,'How did 101 Sprint feel today?');
 assert.equal(questionFor(b,memory.reflections).saved.note,'Rushed the finish');
 for(const sessions of [[],[{...session,quick:false}],[{...session,quickGame:'Golf Five'}],[session,session]]){
  assert.equal(reflectionInsights(memory.reflections,{sessions},day).count,0);
 }
 h.sessions=[session];const review=assess(h,memory,day,now);
 assert.equal(review.reflectionReview.count,1);assert.equal(review.state.observations.length,0);
 assert.equal(review.report.decision,'balanced');
 assert.equal(reflectionInsights(saveReflection([],b,'skip'),h,day).count,0);
});
