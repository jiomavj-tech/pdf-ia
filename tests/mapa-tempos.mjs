import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {contexto,entradas,perfil,opcoes,meta} from './mapa-tempos-fixture.mjs';
const ctx=contexto(),M=ctx.MapaPaginas,B=ctx.BuscaResultado;
const golden=JSON.parse(fs.readFileSync(new URL('./mapa-tempos-golden.json',import.meta.url),'utf8')).hashes;
const by={};let total=0;
for(const [id,entrada] of Object.entries(entradas))for(const p of ['geral','pesca']){
 const lido=ctx.Legendas.ler(entrada),limpo=ctx.LimparFala.processar(lido.falas,perfil(ctx,p)),tags=ctx.Pescaria.etiquetar(limpo.paragrafos.map(x=>x.texto).join(' '));
 if(p==='geral')by[id]={limpo,tags};
 for(const [o,op] of Object.entries(opcoes))for(const f of ['texto','markdown']){
  const d=ctx.Tubo[f+'Detalhado'](meta,limpo,tags,op,ctx.Pescaria),t=ctx.Tubo[f](meta,limpo,tags,op,ctx.Pescaria);
  assert.equal(d.texto,t);
  assert.equal(createHash('sha256').update(t,'utf8').digest('hex'),golden[id+':'+p+':'+o+':'+f],id+':'+p+':'+o+':'+f+' alterou bytes');
  let last=0;
  for(const x of d.intervalos){assert(x.ini>=last&&x.fim>x.ini&&x.fim<=t.length);
   assert(x.tempoIni===null&&x.tempoFim===null||Number.isFinite(x.tempoIni)&&x.tempoIni>=0&&x.tempoFim>x.tempoIni);last=x.fim;}
  total++;
 }
}
assert.equal(total,176);
function get(id,f,op){const {limpo,tags}=by[id];return ctx.Tubo[f+'Detalhado'](meta,limpo,tags,op,ctx.Pescaria);}
function find(d,s){const n=d.texto.indexOf(s);assert(n>=0,s);return [n,n+s.length];}
for(const f of ['texto','markdown'])for(const o of [opcoes.simples,opcoes.tempo,opcoes.completo,opcoes.completoSemTempo]){
 const d=get('srt',f,o),par=find(d,'Primeira referência sintética');
 const t=M.origem(d.intervalos,par);assert.equal(t.tempoIni,1.5);assert.equal(t.tempoFim,4.75);
 const s=M.origem(d.intervalos,find(d,'Segunda passagem sintética'));assert.equal(s.tempoIni,8);assert.equal(s.tempoFim,10);
 const trecho=B.trecho(d.texto,par,t);assert(trecho.inicio>=t.ini&&trecho.fim<=t.fim);
 assert.equal(trecho.antes+trecho.alvo+trecho.depois,d.texto.slice(trecho.inicio,trecho.fim));
 assert.equal(M.origem(d.intervalos,find(d,'Título sintético')),null);
 assert.equal(M.origem(d.intervalos,[t.fim-1,s.ini+1]),null);
 if(o.marcarTempo){const mark=find(d,'[0:01]');assert.equal(M.origem(d.intervalos,mark),null);}
 if(o.auditoria){const audit=find(d,f==='texto'?'o que foi retirado':'O que foi retirado');assert.equal(M.origem(d.intervalos,audit),null);}
}
for(const id of ['jsonSemFim','colagem','texto','tempoInvalido','ttmlRelativo','ordemInvalida']){
 const d=get(id,'texto',opcoes.simples);
 assert(d.intervalos.length>0,id);assert(d.intervalos.every(x=>x.tempoIni===null&&x.tempoFim===null),id);
 // Mesmo sem tempo conhecido, uma ocorrência de corpo é distinguida do título.
 for(const x of d.intervalos)assert.equal(M.origem(d.intervalos,[x.ini,x.fim]).tempoIni,null);
}
for(const [id,ini,fim] of [['vtt',.5,2],['sbv',1.5,3.25],['ttml',1.5,3.25],['json3',1,4.1]]){
 const d=get(id,'markdown',opcoes.tempo);assert.equal(d.intervalos[0].tempoIni,ini,id);assert.equal(d.intervalos[0].tempoFim,fim,id);
}
const repeated=ctx.Legendas.ler(JSON.stringify({events:[
 {tStartMs:1000,dDurationMs:2000,segs:[{utf8:'Repetição sintética completa'}]},
 {tStartMs:1500,dDurationMs:2500,segs:[{utf8:'Repetição sintética completa'}]}
]}));
const clean=ctx.LimparFala.processar(repeated.falas,perfil(ctx,'geral'));
assert.equal(clean.paragrafos.length,1);assert.equal(clean.paragrafos[0].tempoOrigem.ini,1);
assert.equal(clean.paragrafos[0].tempoOrigem.fim,3,'cue repetido sem palavras novas não amplia artificialmente a origem');
const ttmlMedia=ctx.Legendas.ler('<tt ttp:timeBase="media"><p begin="1s" end="3s">Texto fictício.</p></tt>');
assert(ttmlMedia.falas[0].tempoConfirmado);
const ttmlClock=ctx.Legendas.ler('<tt ttp:timeBase="clock"><p begin="1s" end="3s">Texto fictício.</p></tt>');
assert(!ttmlClock.falas[0].tempoConfirmado);
console.log('Mapa temporal: 176 hashes V48 idênticos, SRT/VTT/SBV/TTML/JSON3, tempos de parágrafo reais, deduplicação e sem atribuição para título/marca/nota/cruzamento/tempo incerto.');
