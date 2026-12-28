import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {webcrypto as crypto,createHash} from 'node:crypto';

const origin='https://example.test';
const scope=origin+'/pdf-ia/';
const index=scope+'index.html';
const buckets=new Map();
const events={};
const calls=[],opcoesFetch=[];
let falhaPut=false,falhaOpen=false;
const shell='<html><b id="versaoApp">92</b><button id="btnConverter"></button><button id="ytConverter"></button></html>';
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
    async delete(p){return m.delete(key(p));},
    async keys(){return [...m.keys()].map(url=>({url}));}
  };
};
const caches={keys:async()=>[...buckets.keys()],open:async n=>{if(falhaOpen)throw Error('cache indisponível');return cacheFor(n)},delete:async n=>buckets.delete(n)};
const self={registration:{scope},location:new URL(scope),clients:{claim:async()=>{}},skipWaiting:async()=>{},addEventListener:(n,fn)=>events[n]=fn};
vm.runInNewContext(fs.readFileSync(new URL('../sw.js',import.meta.url),'utf8'),{self,caches,URL,Response,crypto,Uint8Array,fetch:async (req,op)=>{calls.push(req.url);opcoesFetch.push(op?.cache);return nextResponse();}});
cacheFor('giba-financeiro-public-v10.9');
cacheFor('bjj-v1');
cacheFor('pdf-ia-v19');
const asset=name=>fs.readFileSync(new URL('../ocr/'+name,import.meta.url));
const valid=name=>new Response(asset(name));
const hash=bytes=>createHash('sha256').update(Buffer.from(bytes)).digest('hex');
const responseHash=async r=>hash(await r.arrayBuffer());
await cacheFor('pdf-ia-v21').put(scope+'ocr/worker.min.js',valid('worker.min.js'));
await cacheFor('pdf-ia-ocr-r1').put(scope+'ocr/worker.min.js',new Response('ocr-legado inválido'));
await cacheFor('pdf-ia-ocr-r1').put(scope+'ocr/imagens.js',valid('imagens.js'));
await cacheFor('pdf-ia-ocr-r1').put(scope+'ocr/por.traineddata.gz',html('motor errado'));
await cacheFor('pdf-ia-v21').put(scope+'ocr/private-file.pdf',new Response('nao migrar'));
const trigger=async n=>{let p;events[n]({waitUntil:x=>p=x});await p;};
nextResponse=()=>html('<html>Erro temporário</html>');
await assert.rejects(trigger('install'),/Shell offline inválido/);
assert(buckets.has('pdf-ia-v19'));assert(!await cacheFor('pdf-ia-v92').match(index));
nextResponse=()=>html(shell.replace('>92<','>91<'));
await assert.rejects(trigger('install'),/Shell offline inválido/);
nextResponse=()=>new Response(shell,{headers:{'content-type':'text/plain'}});
await assert.rejects(trigger('install'),/Shell offline inválido/);
nextResponse=()=>html(shell);
await trigger('install');const antesMigrar=calls.length;await trigger('activate');assert.equal(calls.length,antesMigrar);
assert(buckets.has('giba-financeiro-public-v10.9'));
assert(buckets.has('bjj-v1'));
assert(!buckets.has('pdf-ia-v19'));
assert(!buckets.has('pdf-ia-v21'));
assert(!buckets.has('pdf-ia-ocr-r1'));
assert.equal(await responseHash(await cacheFor('pdf-ia-ocr-r2').match(scope+'ocr/worker.min.js')),hash(asset('worker.min.js')));
assert.equal(await responseHash(await cacheFor('pdf-ia-ocr-r2').match(scope+'ocr/imagens.js')),hash(asset('imagens.js')));
assert.equal(await cacheFor('pdf-ia-ocr-r2').match(scope+'ocr/por.traineddata.gz'),undefined);
await cacheFor('pdf-ia-ocr-r1').put(scope+'ocr/tesseract.min.js',valid('tesseract.min.js'));
falhaOpen=true;await trigger('activate');assert(buckets.has('pdf-ia-ocr-r1'));falhaOpen=false;
await trigger('activate');assert(!buckets.has('pdf-ia-ocr-r1'));
assert.equal(await responseHash(await cacheFor('pdf-ia-ocr-r2').match(scope+'ocr/tesseract.min.js')),hash(asset('tesseract.min.js')));
assert.equal(await cacheFor('pdf-ia-ocr-r2').match(scope+'ocr/private-file.pdf'),undefined);
const get=(url,mode='navigate')=>{let p;events.fetch({request:{url,mode,destination:mode==='navigate'?'document':'',method:'GET'},respondWith:x=>p=x});return p;};
await cacheFor('pdf-ia-ocr-r1').put(scope+'ocr/tesseract-core-lstm.wasm.js',valid('tesseract-core-lstm.wasm.js'));
falhaPut=true;await trigger('activate');assert(buckets.has('pdf-ia-ocr-r1'));
const antesFallbackLegado=calls.length;nextResponse=()=>{throw new Error('offline');};
assert.equal(await responseHash(await get(scope+'ocr/tesseract-core-lstm.wasm.js','cors')),hash(asset('tesseract-core-lstm.wasm.js')));
assert.equal(calls.length,antesFallbackLegado);assert.equal(await cacheFor('pdf-ia-ocr-r2').match(scope+'ocr/tesseract-core-lstm.wasm.js'),undefined);
falhaPut=false;await trigger('activate');assert(!buckets.has('pdf-ia-ocr-r1'));nextResponse=()=>html(shell);

assert.equal(get(origin+'/Giba-financeiro/'),undefined);
assert.equal(get(scope+'compressores/'),undefined);
assert.equal(get(scope+'private-user.pdf','cors'),undefined);
assert.equal(get(scope+'repetidor/','cors'),undefined);
assert.equal(get(scope+'ocr/private-file.pdf','cors'),undefined);
assert.equal(await (await get(scope+'?v=20')).text(),shell);
assert(!buckets.get('pdf-ia-v92').has(scope+'?v=20'));
nextResponse=()=>html('<html>ERRO 200</html>');
assert.equal(await(await get(scope)).text(),'<html>ERRO 200</html>');
assert.equal(await(await cacheFor('pdf-ia-v92').match(index)).text(),shell);
nextResponse=()=>html(shell.replace('>92<','>93<'));
assert.equal(await(await get(scope)).text(),shell.replace('>92<','>93<'));
assert.equal(await(await cacheFor('pdf-ia-v92').match(index)).text(),shell);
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
const ocr=scope+'ocr/por.traineddata.gz',original=asset('por.traineddata.gz'),mutado=Buffer.from(original);mutado[7]^=1;
for(const errado of [Buffer.from('<html>erro 200</html>'),original.slice(0,-1),Buffer.concat([original,Buffer.from([0])]),mutado]){
  nextResponse=()=>new Response(errado);const recusada=await get(ocr,'cors');
  assert.equal(recusada.status,503);assert.match(await recusada.text(),/integridade/);assert.equal(opcoesFetch.at(-1),'no-store');
  assert.equal(await cacheFor('pdf-ia-ocr-r2').match(ocr),undefined);
}
nextResponse=()=>valid('por.traineddata.gz');
falhaOpen=true;assert.equal(await responseHash(await get(ocr,'cors')),hash(original));falhaOpen=false;
falhaPut=true;assert.equal(await responseHash(await get(ocr,'cors')),hash(original));falhaPut=false;
assert.equal(await cacheFor('pdf-ia-ocr-r2').match(ocr),undefined);
assert.equal(await responseHash(await get(ocr,'cors')),hash(original));
nextResponse=()=>{throw new Error('offline');};
assert.equal(await responseHash(await get(ocr,'cors')),hash(original));
await cacheFor('pdf-ia-ocr-r2').put(ocr,new Response(mutado));
await assert.rejects(get(ocr,'cors'),/offline/);
assert.equal(await cacheFor('pdf-ia-ocr-r2').match(ocr),undefined);
nextResponse=()=>valid('por.traineddata.gz');assert.equal(await responseHash(await get(ocr,'cors')),hash(original));
// Ensure every pinned hash and size accepts the exact distributed asset, not
// only the one used by a specific runtime/browser variant.
for(const nome of ['imagens.js','worker.min.js','tesseract.min.js','tesseract-core-lstm.wasm.js','tesseract-core-simd-lstm.wasm.js']){
  nextResponse=()=>valid(nome);assert.equal(await responseHash(await get(scope+'ocr/'+nome,'cors')),hash(asset(nome)));
}
console.log('Cache: seis ativos OCR exatos, migração válida/inválida, recusa 200/tamanho/SHA, cache corrompido recuperável, offline e quota/cache indisponível aprovados.');

assert(buckets.get('pdf-ia-ocr-r2').has(ocr));
assert(!buckets.get('pdf-ia-v92').has(ocr));

// A script can fire load without exposing its expected global (e.g. a
// direct file:// context without the service worker). The failed promise
// must not permanently trap the session; new explicit calls may retry.
const appHtml=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8'),scripts=[];
const loader=vm.createContext({window:{},document:{
  createElement:()=>({remove(){this.removido=true;}}),
  head:{appendChild:s=>scripts.push(s)}
}});
const corpoNome=nome=>appHtml.slice(appHtml.indexOf('  function '+nome+'()'),appHtml.indexOf('\n  }',appHtml.indexOf('  function '+nome+'()'))+4);
vm.runInContext('var PASTA="ocr/",promessaScript=null,promessaImagens=null;'+corpoNome('carregarScript')+corpoNome('carregarImagens'),loader);
for(const [nome,global] of [['carregarScript','Tesseract'],['carregarImagens','PDFImagens']]){
  const falha=loader[nome](),s=scripts.at(-1);s.onload();
  await assert.rejects(falha,/não (foi|carregaram)/);assert(s.removido);
  const novamente=loader[nome](),s2=scripts.at(-1);assert.notEqual(s,s2);
  loader.window[global]={ficticio:true};s2.onload();assert.equal((await novamente).ficticio,true);
}
console.log('Carregadores OCR: load sem global não prende nova tentativa explícita.');

// Runtime logger generation and current callback; deterministic fake worker
// exercises stale messages and an initialization that resolves after shutdown.
const loggers=[],encerrados=[],ativos=[];
let segurarWorker=false,liberarWorker=null;
const fakeTesseract={createWorker:async(_l,_o,op)=>{
  const id=loggers.length;loggers.push(op.logger);
  const w={terminate:async()=>{encerrados.push(id);}};
  if(segurarWorker)await new Promise(r=>{liberarWorker=r;});
  return w;
}};
const ocrCtx=vm.createContext({window:{Tesseract:fakeTesseract}});
vm.runInContext(appHtml.slice(appHtml.indexOf('var OCR ='),appHtml.indexOf('</script>',appHtml.indexOf('var OCR ='))),ocrCtx);
const O=ocrCtx.OCR;
await O.iniciar((t,f)=>ativos.push(['a',t,f]));loggers[0]({status:'recognizing text',progress:0.25});
await O.iniciar((t,f)=>ativos.push(['b',t,f]));loggers[0]({status:'recognizing text',progress:1.5});
await O.desligar();loggers[0]({status:'recognizing text',progress:0.7});
await O.iniciar((t,f)=>ativos.push(['c',t,f]));loggers[0]({status:'recognizing text',progress:0.8});loggers[1]({status:'loading language traineddata',progress:Infinity});
assert.deepEqual(ativos,[['a','Reconhecendo texto…',0.25],['b','Reconhecendo texto…',1],['c','A carregar o português…',null]]);
assert.deepEqual(encerrados,[0]);await O.desligar();assert.deepEqual(encerrados,[0,1]);
segurarWorker=true;const antigo=O.iniciar(()=>ativos.push(['antigo']));
const antigoRejeitado=assert.rejects(antigo,/Motor OCR já encerrado/);
while(!liberarWorker)await new Promise(r=>setTimeout(r,0));
await O.desligar();segurarWorker=false;
await O.iniciar((t,f)=>ativos.push(['novo',t,f]));liberarWorker();await antigoRejeitado;
loggers[2]({status:'recognizing text',progress:0.9});loggers[3]({status:'recognizing text',progress:0.5});
assert.deepEqual(ativos.at(-1),['novo','Reconhecendo texto…',0.5]);assert(!ativos.some(x=>x[0]==='antigo'));
assert(encerrados.includes(2));await O.desligar();assert(encerrados.includes(3));
console.log('OCR logger: página ativa, progresso finito, mensagens de geração antiga ignoradas e worker tardio encerrado.');
