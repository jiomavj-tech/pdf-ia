import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {contexto,perfil,opcoes,meta} from './mapa-tempos-fixture.mjs';
import {casos} from './mapa-tempos-campos-fixture.mjs';
const c=contexto(),gold=JSON.parse(fs.readFileSync(new URL('./mapa-tempos-campos-golden.json',import.meta.url),'utf8'));
assert.equal(gold.baseline,'V69');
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
assert.equal(total,160);assert.equal(Object.keys(gold.hashes).length,total);
console.log('Campos de timestamp: faixas 0–59, largura e separador WebVTT/TTML estritos, offset TTML válido, JSON3 inválido; 160 hashes V69 intactos.');
