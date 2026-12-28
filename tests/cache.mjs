import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const origin='https://example.test';
const scope=origin+'/pdf-ia/';
const index=scope+'index.html';
const buckets=new Map();
const events={};
const calls=[];
let nextResponse=()=>new Response('<html>ok</html>',{headers:{'content-type':'text/html'}});
const cacheFor=name=>{
  if(!buckets.has(name)) buckets.set(name,new Map());
  const m=buckets.get(name);
  const key=p=>typeof p==='string'?new URL(p,scope).href:p.url;
  return {
    async add(p){m.set(key(p),new Response('asset'));},
    async put(p,r){m.set(key(p),r);},
    async match(p){return m.get(key(p))?.clone();},
    async keys(){return [...m.keys()].map(url=>({url}));}
  };
};
const caches={keys:async()=>[...buckets.keys()],open:async n=>cacheFor(n),delete:async n=>buckets.delete(n)};
const self={registration:{scope},location:new URL(scope),clients:{claim:async()=>{}},skipWaiting:async()=>{},addEventListener:(n,fn)=>events[n]=fn};
vm.runInNewContext(fs.readFileSync(new URL('../sw.js',import.meta.url),'utf8'),{self,caches,URL,Response,fetch:async req=>{calls.push(req.url); return nextResponse();}});
cacheFor('giba-financeiro-public-v10.9');
cacheFor('bjj-v1');
cacheFor('pdf-ia-v19');
await cacheFor('pdf-ia-v21').put(scope+'ocr/worker.min.js',new Response('ocr-legado'));
await cacheFor('pdf-ia-v21').put(scope+'ocr/private-file.pdf',new Response('nao migrar'));
const trigger=async n=>{let p;events[n]({waitUntil:x=>p=x});await p;};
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
assert.equal(await (await get(scope+'?v=20')).text(),'<html>ok</html>');
assert(!buckets.get('pdf-ia-v37').has(scope+'?v=20'));
nextResponse=()=>new Response('oops',{status:404});
assert.equal((await get(scope)).status,404);
nextResponse=()=>new Response('oops',{status:503});
assert.equal(await (await get(index)).text(),'<html>ok</html>');
nextResponse=()=>{throw new Error('offline');};
assert.equal(await (await get(scope+'?fresh=1')).text(),'<html>ok</html>');
nextResponse=()=>new Response('ocr');
const ocr=scope+'ocr/por.traineddata.gz';
assert.equal(await(await get(ocr,'cors')).text(),'ocr');
nextResponse=()=>{throw new Error('offline');};
assert.equal(await(await get(ocr,'cors')).text(),'ocr');
console.log('Cache: isolamento de apps, URLs, fallback, erros HTTP e OCR aprovados.');

assert(buckets.get('pdf-ia-ocr-r1').has(ocr));
assert(!buckets.get('pdf-ia-v37').has(ocr));
