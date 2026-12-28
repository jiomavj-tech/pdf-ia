import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
let stored='',calls=[],handler,timeoutNow=false;
const ctx=vm.createContext({console,URL,TextDecoder,TextEncoder,Uint8Array,Response,AbortController,Set,Number,
 localStorage:{getItem:()=>stored,setItem:(_,v)=>{stored=v;},removeItem:()=>{stored='';}},
 fetch:async(u,o)=>{calls.push([u,o]);return handler(u,o);},
 setTimeout:(fn,ms)=>setTimeout(fn,timeoutNow?1:ms),clearTimeout
});
for(const [a,b] of [['var Nomes =','var MakeZip ='],['var LegendasEntrada=','/* pescaria.js'],['var Pescaria =','</script>']]){
 const start=html.indexOf(a),end=html.indexOf(b,start);vm.runInContext(html.slice(start,end),ctx);
}
const T=ctx.Tubo,E=ctx.LegendasEntrada;
const vid='abcdefghijk',url='https://www.youtube.com/watch?v='+vid+'&feature=private-param',canonical='https://www.youtube.com/watch?v='+vid;
const playlist='PLabcdefghijklm',pu='https://www.youtube.com/playlist?list='+playlist;
const text='WEBVTT\n\n00:00.000 --> 00:02.000\nTexto de teste.\n';
const response=(body,opts={})=>new Response(body,opts);
await assert.rejects(T.buscar(url,'pt'),e=>e.codigo==='sem-repetidor');assert.equal(calls.length,0);
for(const bad of ['http://repetidor.invalid','https://u:p@repetidor.invalid/','https://repetidor.invalid/#x','https://{url}.invalid/','https://repetidor.invalid/\\bad'])assert(!T.moldeValido(bad),bad);
T.guardarRepetidor('https://repetidor.invalid/?url={url}&lang={lang}');
handler=()=>response(text);
const out=await T.buscar(url,'pt');
assert.equal(out.legenda,text);assert.equal(out.videoId,vid);
const [alvo,opts]=calls[0];
assert.equal(new URL(alvo).searchParams.get('url'),canonical);
assert.equal(new URL(alvo).searchParams.get('lang'),'pt');
assert(!alvo.includes('private-param'));
assert.equal(opts.credentials,'omit');assert.equal(opts.redirect,'error');assert.equal(opts.referrerPolicy,'no-referrer');assert.equal(opts.cache,'no-store');
await assert.rejects(T.buscar('https://invalid.test/watch?v='+vid,'pt'),e=>e.codigo==='repetidor-invalido');
assert.equal(calls.length,1);
const wrapped=(x,opts={})=>response(JSON.stringify(x),{headers:{'content-type':'application/json'},...opts});
handler=()=>wrapped({tipo:'video',videoId:vid,legenda:text,duracao:3,titulo:'Teste',canal:'Canal'});
assert.equal((await T.buscar(url,'pt')).duracao,3);
handler=()=>wrapped({tipo:'video',legenda:text},{status:500});await assert.rejects(T.buscar(url,'pt'),e=>e.codigo==='repetidor-falhou');
handler=()=>{const r=response(text);Object.defineProperty(r,'redirected',{value:true});return r;};await assert.rejects(T.buscar(url,'pt'),e=>e.codigo==='repetidor-falhou');
for(const body of ['{','{"legenda":42}','{"tipo":"video","videoId":"abcdefghijX","legenda":"texto"}','{"tipo":"video","videoId":"../invalido","legenda":"texto"}','{"erro":"DADOS_PRIVADOS_NAO_EXIBIR"}','{"legenda":"texto","duracao":-1}','{"events":[null]}']){
 handler=()=>response(body,{headers:{'content-type':'application/json'}});await assert.rejects(T.buscar(url,'pt'),e=>!e.message.includes('DADOS_PRIVADOS_NAO_EXIBIR'));
}
handler=()=>response('<html>intermediario</html>',{headers:{'content-type':'text/html'}});await assert.rejects(T.buscar(url,'pt'));
handler=()=>wrapped({events:[{tStartMs:100,dDurationMs:1000,segs:[{utf8:'Teste'}]}]});assert.match((await T.buscar(url,'pt')).legenda,/Teste/);
handler=()=>response(new Uint8Array([0xc3,0x28]));await assert.rejects(T.buscar(url,'pt'));
handler=()=>response(text,{headers:{'content-length':String(E.MAX_ARQUIVO+1)}});await assert.rejects(T.buscar(url,'pt'),e=>e.codigo==='resposta-limite');
// Simulated actual byte cap using a deliberately smaller fixture-only limit.
const original=E.MAX_ARQUIVO;E.MAX_ARQUIVO=5;
handler=()=>response('123456');await assert.rejects(T.buscar(url,'pt'),e=>e.codigo==='resposta-limite');
E.MAX_ARQUIVO=original;
const videos=[{videoId:vid,titulo:'Teste'},{videoId:vid,titulo:'Duplicado'},{videoId:'lmnopqrstuv'}];
handler=()=>wrapped({tipo:'playlist',playlist,videos});const pl=await T.buscar(pu,'pt');
assert.equal(pl.videos.length,2);assert.equal(pl.videos[0].titulo,'Teste');
for(const bad of [[],[{videoId:'bad'}],Array.from({length:501},()=>({videoId:vid}))]){
 handler=()=>wrapped({tipo:'playlist',playlist,videos:bad});await assert.rejects(T.buscar(pu,'pt'));
}
handler=()=>wrapped({tipo:'playlist',playlist:'PLother0123456',videos});await assert.rejects(T.buscar(pu,'pt'));
const abort=new AbortController();
handler=(_,o)=>new Promise((_,reject)=>o.signal.addEventListener('abort',()=>reject(Error('aborted')),{once:true}));
const pending=T.buscar(url,'pt',abort.signal);abort.abort();await assert.rejects(pending,e=>e.codigo==='cancelado');
timeoutNow=true;await assert.rejects(T.buscar(url,'pt'),e=>e.codigo==='tempo-esgotado');timeoutNow=false;
const before=calls.length;await assert.rejects(T.buscar(url,'pt',abort.signal),e=>e.codigo==='cancelado');assert.equal(calls.length,before);
console.log('Repetidor simulado: offline por default, canonicalização, HTTP/redirect/JSON/HTML/UTF8, limite real/cabeçalho, playlist ID/dedup, timeout/cancelamento, sem rede.');

// Ambiguous sources fail before any fetch, not merely after comparing the response ID.
const callsBefore=calls.length;
for(const invalid of [
 'https://notyoutube.com/watch?v='+vid,
 'https://youtu.be/'+vid+'ZZ',
 'https://www.youtube.com/watch?v='+vid+'&v=lmnopqrstuv',
 'https://www.youtube.com/watch?v='+vid+'&%76='+vid,
 'https://youtu.be/'+vid+'?v=lmnopqrstuv',
 'https://www.youtube.com/watch?v='+vid+'&list=bad',
 'https://www.youtube.com/playlist?list='+playlist+'&list='+playlist,
 'https://example.invalid/?url='+canonical,
 'https://www.youtube.com:443/watch?v='+vid
]){
 await assert.rejects(T.buscar(invalid,'pt'),e=>e.codigo==='repetidor-invalido');
 assert.equal(T.viaRepetidor(invalid,'pt'),null);
}
assert.equal(calls.length,callsBefore);
console.log('Repetidor não fez nenhuma chamada para ID, host ou parâmetros ambíguos, antes da rede.');

// Raw and wrapped JSON3 both reject decoded invalid Unicode before response acceptance.
const badDecoded=String.raw`{"events":[{"tStartMs":0,"dDurationMs":1000,"segs":[{"utf8":"A\ud800B"}]}]}`;
const badNulDecoded=String.raw`{"events":[{"tStartMs":0,"dDurationMs":1000,"segs":[{"utf8":"A\u0000B"}]}]}`;
const goodDecoded=String.raw`{"events":[{"tStartMs":0,"dDurationMs":1000,"segs":[{"utf8":"A\ud83d\ude00B"}]}]}`;
for(const invalid of [badDecoded,badNulDecoded]){
 for(const payload of [invalid,JSON.stringify({tipo:'video',legenda:invalid})]){
   handler=()=>response(payload,{headers:{'content-type':'application/json'}});
   await assert.rejects(T.buscar(url,'pt'),e=>e.codigo==='resposta-estranha'&&/JSON3.*(?:Unicode inválido|NUL)/.test(e.message));
 }
}
for(const payload of [goodDecoded,JSON.stringify({tipo:'video',legenda:goodDecoded})]){
 handler=()=>response(payload,{headers:{'content-type':'application/json'}});
 assert.equal((await T.buscar(url,'pt')).legenda,goodDecoded);
 assert.equal(ctx.Legendas.ler(goodDecoded).falas[0].texto,'A😀B');
}
console.log('Repetidor stub: JSON3 raw/wrapper com Unicode decodificado inválido rejeitado, par válido intacto, sem rede.');
