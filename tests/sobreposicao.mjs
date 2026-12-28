import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {performance} from 'node:perf_hooks';
import {contexto,perfil,opcoes,meta} from './mapa-tempos-fixture.mjs';
import {casos} from './sobreposicao-fixture.mjs';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const start=html.indexOf('  function chave(p)',html.indexOf('var LimparFala ='));
const end=html.indexOf('  function blocoFala(',start);
const src=html.slice(start,end);
assert(src.includes('function corteSobreposicao'));
const instrumento=src.replace('function chave(p) { return','function chave(p) { chamadas++;if(p.length>32)longas++;return');
const avaliar=new Function('ant','novas','let chamadas=0,longas=0;'+instrumento+';return {corte:corteSobreposicao(ant,novas),chamadas,longas};');
const chave=x=>x.toLowerCase().replace(/[^0-9a-zà-ÿ]/gi,'');
function referencia(a,b){
 const max=Math.min(a.length,b.length);
 for(let k=max;k>=1;k--){let ok=true;for(let i=0;i<k;i++)if(chave(a[a.length-k+i])!==chave(b[i])){ok=false;break;}if(ok)return k;}
 return 0;
}
let seed=0x12345678;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed;};
const palavras=['A','a','B','b','café','CAFÉ','cafe','vídeo','x-y','xy','😀','...', 'Á','', 'LONGA'.repeat(20)];
let checagens=0;
for(let n=0;n<2000;n++){
 const a=Array.from({length:rnd()%90},()=>palavras[rnd()%palavras.length]),b=Array.from({length:rnd()%90},()=>palavras[rnd()%palavras.length]);
 // Also construct a guaranteed matching suffix/prefix to exercise long borders.
 if(n%3===0&&a.length&&b.length){const k=1+rnd()%Math.min(a.length,b.length);for(let i=0;i<k;i++)b[i]=a[a.length-k+i];}
 const aa=a.slice(),bb=b.slice(),r=avaliar(a,b);
 assert.equal(r.corte,referencia(a,b),JSON.stringify({n,a,b}));assert.deepEqual(a,aa);assert.deepEqual(b,bb);checagens++;
}
const n=8000,a=Array(n).fill('a'),b=Array(n).fill('a');a[n-1]='b';
const r=avaliar(a,b);assert.equal(r.corte,0);assert(r.chamadas<=12*n,JSON.stringify(r));
const longo=avaliar(Array.from({length:8000},(_,i)=>i%2?'b':'a'),['a','X'.repeat(4000),...Array(7998).fill('a')]);assert(longo.chamadas<=12*n);assert.equal(longo.longas,1);
const c=contexto(),gold=JSON.parse(fs.readFileSync(new URL('./sobreposicao-golden.json',import.meta.url),'utf8'));
assert.equal(gold.baseline,'V71');let hashes=0;
for(const [id,falas] of Object.entries(casos()))for(const p of ['geral','pesca']){
 const t=performance.now(),limpo=c.LimparFala.processar(falas,perfil(c,p)),elapsed=performance.now()-t,tags=c.Pescaria.etiquetar(limpo.paragrafos.map(x=>x.texto).join(' '));
 const h=x=>createHash('sha256').update(x).digest('hex');
 assert.equal(h(JSON.stringify(limpo)),gold.hashes[id+':'+p+':processar']);hashes++;
 for(const f of ['texto','markdown']){const d=c.Tubo[f+'Detalhado'](meta,limpo,tags,opcoes.tempo,c.Pescaria);assert.equal(h(d.texto),gold.hashes[id+':'+p+':'+f]);hashes++;}
 if(id==='adversarial')console.log('Sobreposição benchmark V72',p,Math.round(elapsed)+' ms / 31998 chars');
}
assert.equal(hashes,18);assert.equal(Object.keys(gold.hashes).length,hashes);
console.log('Sobreposição: '+checagens+' comparações diferenciais, '+r.chamadas+' normalizações para 8000 palavras/cue, chave longa uma vez, 18 hashes V71 de processamento/export iguais.');
