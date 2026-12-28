import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {contexto,perfil,opcoes,meta} from './mapa-tempos-fixture.mjs';
import {casos} from './mapa-tempos-framing-fixture.mjs';
const c=contexto(),gold=JSON.parse(fs.readFileSync(new URL('./mapa-tempos-framing-golden.json',import.meta.url),'utf8'));
assert.equal(gold.baseline,'V64');
let total=0;
for(const [id,{entrada,ok,ini,fim}] of Object.entries(casos)){
 const l=c.Legendas.ler(entrada);assert(l.falas.length,id);
 assert(l.falas.every(f=>f.tempoConfirmado===ok),JSON.stringify([id,l.falas]));
 for(const p of ['geral','pesca']){
  const limpo=c.LimparFala.processar(l.falas,perfil(c,p)),tags=c.Pescaria.etiquetar(limpo.paragrafos.map(x=>x.texto).join(' '));
  for(const o of ['simples','tempo'])for(const f of ['texto','markdown']){
   const d=c.Tubo[f+'Detalhado'](meta,limpo,tags,opcoes[o],c.Pescaria),key=[id,p,o,f].join(':');
   assert.equal(createHash('sha256').update(d.texto,'utf8').digest('hex'),gold.hashes[key],key+' alterou export histórico');
   assert(d.intervalos.length,id);
   for(const x of d.intervalos){
    const fonte=c.MapaPaginas.origem(d.intervalos,[x.ini,x.fim]);assert(fonte,id);
    assert.equal(fonte.tempoIni,ok?ini:null,id);assert.equal(fonte.tempoFim,ok?fim:null,id);
    const trecho=c.BuscaResultado.trecho(d.texto,[x.ini,x.fim],fonte);
    assert.equal(trecho.antes+trecho.alvo+trecho.depois,d.texto.slice(trecho.inicio,trecho.fim));
   }
   total++;
  }
 }
}
assert.equal(total,128);assert.equal(Object.keys(gold.hashes).length,total);
const oversized=c.Legendas.ler('WEBVTT\n\n00:01.000 --> 00:02.000 '+ 'line:1 '.repeat(1000)+'\nTexto sintético.\n');
assert(!oversized.falas[0].tempoConfirmado);
const bigAttrs=c.Legendas.ler('<tt><p begin="1s" end="2s" class="'+ 'x'.repeat(66000)+'">Texto sintético.</p></tt>');
assert(!bigAttrs.falas[0].tempoConfirmado);
console.log('Origem temporal estrita: prefixo/negativo/sufixo, settings duplicados, atributos XML exatos, TTML conflito/nested, limites e settings válidos; 128 hashes V64 históricos idênticos.');
