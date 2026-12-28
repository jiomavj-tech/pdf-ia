import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const ctx=vm.createContext({TextEncoder,TextDecoder,Uint8Array,Uint16Array,Uint32Array,Int32Array,DataView,Blob,Response,DecompressionStream,CompressionStream,crypto,atob,btoa,setTimeout,console});
vm.runInContext(html.slice(html.indexOf('var PDFText ='),html.indexOf('/* zip.js')),ctx);
const {PDFText,ToMarkdown}=ctx;
function makePDF(rows){
 const stream=rows.map(([x,y,size,text])=>'BT /F1 '+size+' Tf '+x+' '+y+' Td ('+text.replace(/[()\\]/g,'\\$&')+') Tj ET').join('\n');
 const objs=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 640 800] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>','<< /Length '+Buffer.byteLength(stream)+' >>\nstream\n'+stream+'\nendstream','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'];
 let s='%PDF-1.4\n', offsets=[0];objs.forEach((o,i)=>{offsets.push(s.length);s+=(i+1)+' 0 obj\n'+o+'\nendobj\n';});
 const xref=s.length;s+='xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';
 return Uint8Array.from(Buffer.from(s,'latin1'));
}
const colRows=[[50,750,18,'Estudo de duas colunas']];
for(let i=0;i<5;i++) {
 colRows.push([50,700-i*20,11,['Primeira linha da esquerda','Segunda linha do primeiro texto','Terceira etapa desta leitura','Quarta passagem do estudo','Quinta frase encerra a esquerda'][i]]);
 colRows.push([350,700-i*20,11,['Inicio da segunda coluna','Outra parte segue esta ideia','Terceira frase do segundo texto','Quarta linha da coluna direita','Ultima frase da coluna direita'][i]]);
}
colRows.push([50,60,10,'Fim do documento']);
const prosa=await PDFText.extract(makePDF(colRows));
console.log('Origem colunas',prosa.pages[0].lines.map(l=>l.text));
console.log('Markdown original',ToMarkdown.convert(prosa.pages,{pageMarks:true}));
const tableRows=[[50,750,18,'Tabela de medidas'],[50,700,11,'Item'],[350,700,11,'Valor'],[50,680,11,'Motor'],[350,680,11,'450'],[50,660,11,'Cabo'],[350,660,11,'20'],[50,640,11,'Sensor'],[350,640,11,'150'],[50,60,10,'Fim do documento']];
const tabela=await PDFText.extract(makePDF(tableRows));
console.log('Origem tabela',tabela.pages[0].lines.map(l=>l.text));
console.log('Markdown tabela',ToMarkdown.convert(tabela.pages,{pageMarks:true}));
const ordenada=PDFText.separarColunas(prosa.pages[0].lines);
assert.equal(ordenada.zonas,1);
assert.equal(ordenada.lines.length,12);
const texto=ordenada.lines.map(l=>l.text).join('\n');
assert(texto.indexOf('Quinta frase encerra a esquerda')<texto.indexOf('Inicio da segunda coluna'));
assert(texto.startsWith('Estudo de duas colunas'));
assert(texto.endsWith('Fim do documento'));
const palavrasAntes=prosa.pages[0].lines.map(l=>l.text).join(' ').split(/\s+/).sort().join(' ');
assert.equal(texto.split(/\s+/).sort().join(' '),palavrasAntes);
assert.equal(PDFText.separarColunas(tabela.pages[0].lines).zonas,0);
const md=ToMarkdown.convert(tabela.pages,{pageMarks:true});
assert.match(md,/\| Item \| Valor \|/);
assert.match(md,/\| Motor \| 450 \|/);
assert.match(md,/\| Sensor \| 150 \|/);
assert.match(md,/<!-- página 1 -->/);
assert(!ToMarkdown.convert(prosa.pages).includes('|---|---|'));
console.log('Layout PDF sintético: ordem de colunas, página/título/rodapé, palavras preservadas e tabela numérica aprovados.');

const {hifensPDF}=await import('./hifens-fixture.cjs').then(r=>r.default);
const hDoc=await PDFText.extract(Uint8Array.from(hifensPDF()));
const hMd=ToMarkdown.convert(hDoc.pages,{hifens:'conservador'});
assert.match(hMd,/ar-condicionado vídeo-porteiro cons-trução construção guarda-chuva/);
assert.match(hMd,/220-\n240 V/);assert.match(hMd,/GZ-\n4/);
assert.match(hMd,/manual-\ncapítulo/);assert.match(hMd,/coluna-\noutra/);
assert.match(hMd,/fim-\n\nseguinte/);
const hOriginal=ToMarkdown.convert(hDoc.pages,{hifens:'original'});
assert.match(hOriginal,/ar-\ncondicionado/);assert.match(hOriginal,/cons\u00AD\ntrução/);
const hHeuristico=ToMarkdown.convert(hDoc.pages,{hifens:'heuristico'});
assert.match(hHeuristico,/arcondicionado vídeoporteiro construção/);
assert.match(hHeuristico,/manual-\ncapítulo/);
console.log('Markdown: hífen conservador, original e heurístico com fronteiras de fonte e números aprovados.');
