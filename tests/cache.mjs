import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const origin='https://example.test';
const scope=origin+'/pdf-ia/';
const index=scope+'index.html';
const buckets=new Map();
const events={};
const calls=[];
let falhaPut=false,falhaOpen=false;
const shell='<html><b id="versaoApp">78</b><button id="btnConverter"></button><button id="ytConverter"></button></html>';
const html=t=>new Response(t,{headers:{'content-type':'text/html'}});
let nextResponse=()=>html(shell);
const cacheFor=name=>{
  if(!buckets.has(name)) buckets.set(name,new Map());
  const m=buckets.get(name);
  const key=p=>typeof p==='string'?new URL(p,scope).href:p.url;
  return {
    async add(p){m.set(key(p),new Response('asset'));},
    async put(p,r){if(falhaPut)throw Error('quota');m.set(key(p),r);},
    async match(p){return m.get(key(p))?.clone();},
    async keys(){return [...m.keys()].map(url=>({url}));}
  };
};
const caches={keys:async()=>[...buckets.keys()],open:async n=>{if(falhaOpen)throw Error('cache indisponível');return cacheFor(n)},delete:async n=>buckets.delete(n)};
const self={registration:{scope},location:new URL(scope),clients:{claim:async()=>{}},skipWaiting:async()=>{},addEventListener:(n,fn)=>events[n]=fn};
vm.runInNewContext(fs.readFileSync(new URL('../sw.js',import.meta.url),'utf8'),{self,caches,URL,Response,fetch:async req=>{calls.push(req.url); return nextResponse();}});
cacheFor('giba-financeiro-public-v10.9');
cacheFor('bjj-v1');
cacheFor('pdf-ia-v19');
await cacheFor('pdf-ia-v21').put(scope+'ocr/worker.min.js',new Response('ocr-legado'));
await cacheFor('pdf-ia-v21').put(scope+'ocr/private-file.pdf',new Response('nao migrar'));
const trigger=async n=>{let p;events[n]({waitUntil:x=>p=x});await p;};
nextResponse=()=>html('<html>Erro temporário</html>');
await assert.rejects(trigger('install'),/Shell offline inválido/);
assert(buckets.has('pdf-ia-v19'));assert(!await cacheFor('pdf-ia-v78').match(index));
nextResponse=()=>html(shell.replace('>78<','>77<'));
await assert.rejects(trigger('install'),/Shell offline inválido/);
nextResponse=()=>new Response(shell,{headers:{'content-type':'text/plain'}});
await assert.rejects(trigger('install'),/Shell offline inválido/);
nextResponse=()=>html(shell);
await trigger('install');await trigger('activate');
assert(buckets.has('giba-financeiro-public-v10.9'));
assert(buckets.has('bjj-v1'));
assert(!buckets.has('pdf-ia-v19'));
assert(!buckets.has('pdf-ia-v21'));
assert.equal(await (await cacheFor('pdf-ia-ocr-r1').match(scope+'ocr/worker.min.js')).text(),'ocr-legado');
assert.equal(await cacheFor('pdf-ia-ocr-r1').match(scope+'ocr/private-file.pdf'),undefined);
const get=(url,mode='navigate')=>{let p;events.fetch({request:{url,mode,destination:mode==='navigate'?'document':'',method:'GET'},respondWith:x=>p=x});return p;};
assert.equal(get(origin+'/Giba-financeiro/'),undefined);
assert.equal(get(scope+'compressores/'),undefined);
assert.equal(get(scope+'private-user.pdf','cors'),undefined);
assert.equal(get(scope+'repetidor/','cors'),undefined);
assert.equal(get(scope+'ocr/private-file.pdf','cors'),undefined);
assert.equal(await (await get(scope+'?v=20')).text(),shell);
assert(!buckets.get('pdf-ia-v78').has(scope+'?v=20'));
nextResponse=()=>html('<html>ERRO 200</html>');
assert.equal(await(await get(scope)).text(),'<html>ERRO 200</html>');
assert.equal(await(await cacheFor('pdf-ia-v78').match(index)).text(),shell);
nextResponse=()=>html(shell.replace('>78<','>79<'));
assert.equal(await(await get(scope)).text(),shell.replace('>78<','>79<'));
assert.equal(await(await cacheFor('pdf-ia-v78').match(index)).text(),shell);
nextResponse=()=>html(shell);falhaPut=true;
assert.equal(await(await get(scope)).text(),shell);falhaPut=false;falhaOpen=true;
assert.equal(await(await get(scope)).text(),shell);
nextResponse=()=>new Response('asset rede');
assert.equal(await(await get(scope+'icone-192.png','cors')).text(),'asset rede');
falhaOpen=false;
nextResponse=()=>new Response('oops',{status:404});
assert.equal((await get(scope)).status,404);
nextResponse=()=>new Response('oops',{status:503});
assert.equal(await (await get(index)).text(),shell);
nextResponse=()=>{throw new Error('offline');};
assert.equal(await (await get(scope+'?fresh=1')).text(),shell);
nextResponse=()=>new Response('ocr');
const ocr=scope+'ocr/por.traineddata.gz';
assert.equal(await(await get(ocr,'cors')).text(),'ocr');
nextResponse=()=>{throw new Error('offline');};
assert.equal(await(await get(ocr,'cors')).text(),'ocr');
console.log('Cache: isolamento de apps, URLs, fallback, erros HTTP e OCR aprovados.');

assert(buckets.get('pdf-ia-ocr-r1').has(ocr));
assert(!buckets.get('pdf-ia-v78').has(ocr));
