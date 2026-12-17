import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
const root=new URL('../site/',import.meta.url);
const paths=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?paths(new URL(e.name+'/',dir)):[new URL(e.name,dir)]);
// Lightweight source inventory, not a full JavaScript parser. Restrict static
// matches to import/export declarations rather than prose containing "from".
function moduleSpecifiers(source){
 const declarations=/(?:^|[;\n])\s*(?:import\s+(?:(?:[\w$*,{}\s]+?)\bfrom\s*)?|export\s+(?:\*(?:\s+as\s+[\w$]+)?|\{[^}]*\})\s*from\s*)['"]([^'"\n]+)['"]/g;
 const dynamic=/\bimport\s*\(\s*['"]([^'"\n]+)['"]\s*[,)]/g;
 return [...source.matchAll(declarations),...source.matchAll(dynamic)].map(m=>m[1]);
}
test('Module inventory distinguishes declarations from ordinary coaching prose',()=>{
 const source=["import {a} from './a.mjs';","import './b.mjs';","export * from './c.mjs';","export {a} from './d.mjs';","import {\n a,\n b\n} from './e.mjs';","const summary='The recorded result changed from '+evidence.earlier+' to '+evidence.recent;","const x=import('https://example.invalid/remote.mjs');","import x from 'external-package';"].join('\n');
 assert.deepEqual(moduleSpecifiers(source),['./a.mjs','./b.mjs','./c.mjs','./d.mjs','./e.mjs','external-package','https://example.invalid/remote.mjs']);
});
test('Local runtime permits only the reviewed same-origin release check and no remote embedded assets',()=>{
 const files=paths(root);
 assert.ok(files.length>=86);
 const transport=/\b(?:fetch\s*\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon\s*\(|importScripts\s*\(|RTCPeerConnection\b)/g;
 const remoteAsset=/(?:\b(?:src|href|action)\s*=\s*["'](?:https?:|\/\/)|url\(\s*["']?(?:https?:|\/\/)|@import\s+["'](?:https?:|\/\/))/gi;
 const allowedLink='https://tribalspamdex.github.io/Intelligent-Darts-Coach/';
 const art=/^ghost-(?:hero|macro|double|bull)\.webp$/;
 const manifest=JSON.parse(fs.readFileSync(new URL('release.json',root),'utf8'));
 let scanned=0,referenceURLs=0;
 for(const file of files){
  const name=decodeURIComponent(file.pathname.slice(root.pathname.length));
  if(name==='release.json'){
   const release=JSON.parse(fs.readFileSync(file,'utf8'));
   assert.deepEqual(Object.keys(release).sort(),['build','files','version']);
   assert.match(release.build,/^[a-f0-9]{64}$/);
   for(const [asset,digest] of Object.entries(release.files)){assert.ok(art.test(asset)||asset==='ghost.css'||/^[a-z0-9./-]+\.(?:html|mjs|js)$/.test(asset),asset);assert.match(digest,/^[a-f0-9]{64}$/)}
   continue;
  }
  if(art.test(name)){
   const bytes=fs.readFileSync(file);
   assert.ok(manifest.files[name]);
   assert.equal(bytes.toString('ascii',0,4),'RIFF');
   assert.equal(bytes.readUInt32LE(4)+8,bytes.length);
   assert.equal(bytes.toString('ascii',8,12),'WEBP');
   scanned++;continue;
  }
  assert.match(name,/^(?:ghost\.css|.+\.(?:mjs|js|html))$/i,'Review additional runtime file type: '+name);
  let source=fs.readFileSync(file,'utf8');scanned++;
  if(name==='ghost.css'){
   assert.ok(manifest.files[name]);
   // Font licences contain attribution URLs inside non-executable comments.
   source=source.replace(/\/\*[\s\S]*?\*\//g,'');
   assert.doesNotMatch(source,/@import\b/i);
   const paths=[...source.matchAll(/\burl\(\s*["']?([^"')\s]+)/gi)].map(m=>m[1]);
   assert.ok(paths.length>=4);
   for(const url of paths){
    if(/^data:font\/woff;base64,d09GRg[A-Za-z0-9+/]+=*$/.test(url))continue;
    assert.ok(url.startsWith('./')&&art.test(url.slice(2))&&manifest.files[url.slice(2)],url.slice(0,70));
   }
  }
  if(name==='index.html'){
   // The only approved transport is a same-origin, bodyless release check.
   const approved="fetch('./release.json?check='+Date.now(),{cache:'no-store',signal:abort.signal})";
   assert.equal(source.split(approved).length,2,'Release check must be the exact reviewed request');
   source=source.replace(approved,'REVIEWED_BODYLESS_RELEASE_CHECK');
  }
  assert.deepEqual(source.match(transport)??[],[],name+' introduces a direct network transport; review before publication');
  assert.deepEqual(source.match(remoteAsset)??[],[],name+' introduces a remote resource');
  const urls=[...source.matchAll(/https?:\/\/[^\s"'<>\\]+/g)];
  for(const m of urls){
   if(name==='engine/knowledge.mjs'){
    assert.match(source.slice(Math.max(0,m.index-12),m.index),/"url": "$/,'Unexpected knowledge URL use');
    referenceURLs++;
   }else{
    assert.equal(name,'index.html');assert.equal(m[0],allowedLink);
    assert.ok(source.slice(Math.max(0,m.index-100),m.index).includes('function shareDartsApp()'));
   }
  }
  // Literal module references must resolve within the local runtime.
  for(const spec of moduleSpecifiers(source)){
   assert.ok(spec.startsWith('./')||spec.startsWith('../'),name+' nonlocal import '+spec);
   assert.ok(new URL(spec,file).href.startsWith(root.href),name+' import escapes runtime '+spec);
  }
 }
 console.log('Static local runtime privacy inventory: '+scanned+' files; '+referenceURLs+' source reference URLs');
});

test('online release check transmits only a timestamp to its own origin',async()=>{
 const html=fs.readFileSync(new URL('index.html',root),'utf8');
 const code=html.slice(html.indexOf('async function deployedRelease(){'),html.indexOf(' function newer('));
 const requests=[],release={version:'2.0.0-dev56',build:'a'.repeat(64)};
 const sandbox={AbortController,setTimeout,clearTimeout,Date,Error,fetch:async(url,options)=>{requests.push({url,options});return {ok:true,json:async()=>release}}};
 vm.createContext(sandbox);vm.runInContext(code,sandbox);
 await vm.runInContext('deployedRelease()',sandbox);
 assert.equal(requests.length,1);assert.match(requests[0].url,/^\.\/release\.json\?check=\d+$/);
 assert.deepEqual(Object.keys(requests[0].options).sort(),['cache','signal']);assert.equal(requests[0].options.cache,'no-store');
});
