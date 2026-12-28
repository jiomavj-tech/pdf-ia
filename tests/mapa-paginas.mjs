import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {contexto,cenarios,opcoes} from './mapa-paginas-fixture.mjs';
const ctx=contexto(),cases=await cenarios(ctx),golden=JSON.parse(fs.readFileSync(new URL('./mapa-paginas-golden.json',import.meta.url),'utf8'));
const M=ctx.MapaPaginas,B=ctx.BuscaResultado;
let total=0;
for(const [nome,pages] of Object.entries(cases))for(const [k,op] of Object.entries(opcoes)){
 const d=ctx.build(pages,op),h=createHash('sha256').update(d.texto,'utf8').digest('hex');
 assert.equal(h,golden.hashes[nome+':'+k],nome+':'+k+' mudou os bytes');total++;
 let last=0;
 for(const p of d.intervalos){
  assert(p.ini>=last&&p.fim>p.ini&&p.fim<=d.texto.length);
  assert(pages.some(x=>x.n===p.n&&!x.redacaoBloqueada));last=p.fim;
 }
 assert.equal(new Set(Array.from(d.intervalos,p=>p.n)).size,d.intervalos.length);
}
assert.equal(total,Object.keys(golden.hashes).length);
const find=(doc,s)=>{const a=doc.texto.indexOf(s);assert(a>=0,s);return [a,a+s.length];};
for(const options of [opcoes.txtPadrao,opcoes.txtMarcas,opcoes.mdPadrao,opcoes.mdMarcas]){
 const doc=ctx.build(cases.busca,options),par=find(doc,'Café exclusivo');
 const p=M.origem(doc.intervalos,par);assert.equal(p.n,24);assert.equal(p.ocr,false);
 const snip=B.trecho(doc.texto,par,p);
 assert(snip.inicio>=p.ini&&snip.fim<=p.fim);assert.equal(snip.antes+snip.alvo+snip.depois,doc.texto.slice(snip.inicio,snip.fim));
 const first=doc.intervalos[0],second=doc.intervalos[1];
 assert.equal(M.origem(doc.intervalos,[first.fim-1,second.ini+1]),null);
 if(options.optPages){
  const marker=options.formato==='md'?'<!-- página 24 -->':'[página 24]';
  assert.equal(M.origem(doc.intervalos,find(doc,marker)),null);
 }
 doc.texto+='\n\n[NOTA] Páginas omitidas.';
 assert.equal(M.origem(doc.intervalos,find(doc,'Páginas omitidas')),null);
}
for(const options of [opcoes.txtPadrao,opcoes.txtMarcas,opcoes.mdPadrao,opcoes.mdMarcas]){
 const d=ctx.build(cases.manual,options),p=M.origem(d.intervalos,find(d,'OCR'));
 assert.equal(p.n,7);assert(p.ocr&&p.parcial);
 assert(!d.intervalos.some(x=>x.n===4||x.n===8));
 const q=M.origem(d.intervalos,find(d,'Último trecho'));assert.equal(q.n,9);assert(!q.ocr&&!q.parcial);
}
const cross=M.novo();M.adicionar(cross,'A   ',{n:1});M.adicionar(cross,'\n\n');M.adicionar(cross,'   B',{n:2});
const expected=cross.texto.replace(/[ \t\u00A0]{3,}/g,'  ').replace(/ *\n */g,'\n').replace(/\n{3,}/g,'\n\n');
M.substituir(cross,/[ \t\u00A0]{3,}/g,'  ');M.substituir(cross,/ *\n */g,'\n');M.substituir(cross,/\n{3,}/g,'\n\n');
assert.equal(cross.texto,expected);
assert.equal(M.origem(cross.intervalos,find(cross,'A')).n,1);assert.equal(M.origem(cross.intervalos,find(cross,'B')).n,2);
assert.equal(M.origem(cross.intervalos,[0,cross.texto.length]),null);
assert.equal(M.origem([], [0,1]),null);
console.log('Mapa efêmero: 60 hashes V47 idênticos TXT/MD; página real com marcas on/off, OCR e parcial, sem inferência em marca/nota/cruzamento, trecho literal nos limites da página.');
