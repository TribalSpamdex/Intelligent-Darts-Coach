import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createHash,webcrypto} from 'node:crypto';
const root=new URL('../site/',import.meta.url),sw=fs.readFileSync(new URL('sw.js',root),'utf8');
const manifest=JSON.parse(fs.readFileSync(new URL('release.json',root)));
const hash=b=>createHash('sha256').update(b).digest('hex');
test('published manifest pins every exact runtime byte and worker',()=>{
 for(const [path,digest] of Object.entries(manifest.files))assert.equal(hash(fs.readFileSync(new URL(path,root))),digest,path);
 assert.ok(fs.readFileSync(new URL('index.html',root),'utf8').includes('<title>Intelligent Darts Coach V'+manifest.version+'</title>'));
});
async function install({corrupt=false,existing=false,newer=false}={}){
 const handlers={},effects=[],scope='https://example.test/site/',cache='IDC:assets:'+manifest.version;
 const assets=JSON.parse(sw.match(/const ASSETS=(\[.*?\]);/s)[1]);
 const urls=[...new Set(assets.flatMap(p=>[p,p.split('?')[0]]))].map(p=>new URL(p,scope).href);
 let created=false;
 vm.runInNewContext(sw,{self:{registration:{scope},addEventListener:(n,f)=>handlers[n]=f},URL,Request,Response,Set,Promise,Uint8Array,crypto:webcrypto,
 caches:{keys:async()=>[...(existing?[cache]:[]),...(newer?['IDC:assets:2.0.0-dev9999']:[]),...(created?[cache]:[])],delete:async n=>effects.push('delete:'+n),open:async()=>{effects.push('open');created=true;return {addAll:async()=>effects.push('download'),keys:async()=>urls.map(url=>({url})),match:async url=>{const p=new URL(url).pathname.slice('/site/'.length);return new Response(corrupt&&p==='engine/engine.mjs'?'changed module':fs.readFileSync(new URL(p,root)))}}}}});
 let task;handlers.install({waitUntil:p=>task=p});
 return {task,effects};
}
test('authentic bytes pass worker integrity validation',async()=>{const x=await install();await x.task;assert.deepEqual(x.effects,['open','download','open','open','open']);});
test('changed module fails installation and removes only its own partial cache',async()=>{const x=await install({corrupt:true});await assert.rejects(x.task,/Release file mismatch/);assert.equal(x.effects.at(-1),'delete:IDC:assets:'+manifest.version);});
test('same-version replacement and downgrade cannot touch existing generations',async()=>{for(const args of [{existing:true},{newer:true}]){const x=await install(args);await assert.rejects(x.task,/already exists|Older release/);assert.deepEqual(x.effects,[]);}});
