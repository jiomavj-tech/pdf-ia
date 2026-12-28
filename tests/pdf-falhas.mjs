import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const ctx=vm.createContext({TextEncoder,TextDecoder,Uint8Array,Uint16Array,Uint32Array,Int32Array,DataView,Blob,Response,DecompressionStream,CompressionStream,crypto,atob,btoa,setTimeout,console});
vm.runInContext(html.slice(html.indexOf('var PDFText ='),html.indexOf('/* tomd.js')),ctx);
const {PDFText}=ctx;
const protegidos=JSON.parse(fs.readFileSync(new URL('./protegidos.json',import.meta.url),'utf8'));
for(const [fmt,b64] of Object.entries(protegidos)){
 await assert.rejects(PDFText.extract(new Uint8Array(Buffer.from(b64,'base64'))),err=>{
  console.log(fmt,err.code,err.message);return err.code===(fmt==='aes256'?'encrypted-aes256':'encrypted-password');
 });
}
const trunc=Uint8Array.from(Buffer.from('%PDF-1.4\ntruncado'));
await assert.rejects(PDFText.extract(trunc),e=>e.code==='pdf-xref-unconfirmed');
const invalidStream='not-a-deflate-block';
let bad='%PDF-1.4\n1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 300 400] /Contents 4 0 R >> endobj\n4 0 obj << /Length '+invalidStream.length+' /Filter /FlateDecode >> stream\n'+invalidStream+'\nendstream endobj\n';
const badOffsets=Array.from({length:4},(_,i)=>bad.indexOf((i+1)+' 0 obj'));const badXref=bad.length;
bad+='xref\n0 5\n0000000000 65535 f \n'+badOffsets.map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size 5 /Root 1 0 R >>\nstartxref\n'+badXref+'\n%%EOF\n';
const corrompido=await PDFText.extract(Uint8Array.from(Buffer.from(bad)));
assert.equal(corrompido.pages.length,1);
assert.match(corrompido.pages[0].falhas[0],/corrompido ou ilegível/);
const compressed=new Uint8Array(await new Response(new Blob(['A'.repeat(2048)]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
await assert.rejects(PDFText._inflate(compressed,1024),e=>e.code==='pdf-stream-limit');
const ok=await PDFText._inflate(compressed,2048);assert.equal(ok.length,2048);
console.log('PDF protegido, truncado, fluxo corrompido e descompressão limitada aprovados.');

// Proveniência não muda o texto e só é emitida quando pertinente.
const docHTML=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const provenance=new Function('Nomes',docHTML.slice(docHTML.indexOf('  function paginasEmFaixas('),docHTML.indexOf('  function card(file,res,ocrInfo,wanted,op){'))+';return provenienciaPDF')({meta:v=>String(v).replace(/\n/g,' ')});
const pg=(n,more={})=>({n,lines:[{text:'Texto nativo fictício.'}],...more});
assert.deepEqual(provenance({pages:[pg(1)],numPages:1},null,null,[]),{nota:'',parcial:false});
const selected=provenance({pages:[pg(1)],numPages:1},null,new Set([1,2,3,4]),[]);
assert.match(selected.nota,/solicitadas: 1–4/);assert.match(selected.nota,/inexistentes no PDF: 2–4/);assert(selected.parcial);
const partial=provenance({pages:[pg(1)],numPages:12,cancelado:true},null,null,[]);
assert.match(partial.nota,/interrompida antes/);assert.match(partial.nota,/1 de 12/);
const mix=provenance({pages:[pg(1,{ocr:true,ocrMista:true,ocrEstado:'reconhecido'}),pg(2,{lines:[],ocrEstado:'pendente'})],numPages:2,cancelado:true,ocrCancelado:true},{total:2,feitas:1},null,[]);
assert.match(mix.nota,/OCR aplicado nas páginas: 1/);
assert.match(mix.nota,/Páginas mistas.*: 1/);
assert.match(mix.nota,/OCR não concluído: 2/);
assert.match(mix.nota,/sem texto extraído: 2/);
assert.match(mix.nota,/interrompida durante OCR/);assert(mix.parcial);
console.log('Proveniência PDF: normal sem nota, faixa ausente, OCR misto e cancelamento aprovados.');

// Mapeamentos explícitos CMap e fontes vetoriais sintéticas independentes.
const {cmapPDF,simplePDF,fontPDF,esperado}=await import('./cmap-fixture.cjs').then(r=>r.default);
for(const [fixture,estrito,quantos,glifos] of [
  [cmapPDF(),esperado,0,0],
  [cmapPDF('41810542810A'),'A�B�',2,0],
  [simplePDF(),'Acão ç€',0,0],
  [fontPDF({missing:true}),'A�',1,1],
  [fontPDF({remap:true}),'B',0,1],
  [fontPDF({ambiguous:true}),'�',1,0]
]){
  const resultado=await PDFText.extract(Uint8Array.from(fixture)),pagina=resultado.pages[0];
  assert.equal(pagina.lines.map(l=>l.text).join('\n'),estrito);
  assert.equal(pagina.glifosRecuperados,glifos);
  if(quantos)assert.match(pagina.falhas.join(' '),new RegExp(quantos+' código\\(s\\) de fonte sem mapeamento Unicode confiável'));
  else assert.equal(pagina.falhas.length,0);
}
assert.equal(PDFText._glyph('uni00660069'),'fi');
assert.equal(PDFText._glyph('u1F600'),'😀');
assert.equal(PDFText._glyph('u110000'),'');
assert.equal(PDFText._glyph('uniD800'),'');
assert.equal(PDFText._glyph('constructor'),'');
console.log('CMap sintético 1/2/4 bytes, chaves de mesmo valor, acentos/emoji/ligaturas, CID→GID e fontes independentes/ambíguas aprovados.');

// Form XObjects: escopos, matrizes, repetição e exclusão de recursos não invocados.
const {formsPDF,cyclePDF,depthPDF,scopePDF,budgetPDF}=await import('./forms-fixture.cjs').then(r=>r.default);
const forms=await PDFText.extract(Uint8Array.from(formsPDF()));
const formLines=Array.from(forms.pages[0].lines,l=>[l.text,l.parts[0].x,l.y,l.size]);
assert.deepEqual(formLines,[
 ['Cabecalho A',50,750,12],['Texto do formulario B',60,540,24],
 ['Texto interno C',104,470,20],['Texto do formulario B',220,290,24],
 ['Texto interno C',264,220,20],['Recurso herdado A',45,160,12],['Rodape A',50,100,12]
]);
assert.equal(forms.pages[0].falhas.length,0);
const cy=await PDFText.extract(Uint8Array.from(cyclePDF()));
assert.deepEqual(Array.from(cy.pages[0].lines,l=>l.text),['Inicio da pagina','Antes do ciclo','Depois do ciclo','Fim da pagina']);
assert.match(cy.pages[0].falhas.join(' '),/Ciclo de formulário XObject interrompido/);
assert.match(cy.pages[0].falhas.join(' '),/Fluxo de formulário XObject ilegível/);
assert.match(cy.pages[0].falhas.join(' '),/XObject referenciado não pôde ser localizado/);
const deep=await PDFText.extract(Uint8Array.from(depthPDF()));
const dtext=Array.from(deep.pages[0].lines,l=>l.text);
assert.equal(dtext.length,14);assert(dtext.includes('Nivel 12')&&!dtext.includes('Nivel 13'));
assert.equal(dtext.at(-1),'Fim da cadeia');assert.match(deep.pages[0].falhas.join(' '),/profundidade de 12/);
const scope=await PDFText.extract(Uint8Array.from(scopePDF()));
assert.deepEqual(Array.from(scope.pages[0].lines,l=>l.text),['Pagina A','Texto B','Restaurado A','�','Rotado','Final A']);
const rot=scope.pages[0].lines.find(l=>l.text==='Rotado');assert.equal(rot.parts[0].x,110);assert.equal(rot.y,250);
assert.match(scope.pages[0].falhas.join(' '),/fonte ausente no escopo/);
assert.match(scope.pages[0].falhas.join(' '),/Matriz de formulário XObject inválida/);
for(const kind of ['count','bytes']){
 const lim=await PDFText.extract(Uint8Array.from(budgetPDF(kind)));
 assert.deepEqual(Array.from(lim.pages[0].lines,l=>l.text),['Antes do limite','Depois do limite']);
 assert.match(lim.pages[0].falhas.join(' '),kind==='count'?/2048 invocações/:/32 MB de fluxos/);
}
let chamadas=-1,pronto=false;
const stopped=await PDFText.extract(Uint8Array.from(formsPDF()),{onPreparacao:etapa=>{if(etapa==="Preparação concluída")pronto=true;},cancelado:()=>pronto&&++chamadas>=4});
assert(stopped.cancelado);
assert(stopped.pages[0].lines.some(l=>l.text==='Cabecalho A'));
assert(!stopped.pages[0].lines.some(l=>l.text==='Rodape A'));
assert.match(stopped.pages[0].falhas.join(' '),/conteúdo da página não foi processada devido à interrupção/);
console.log('Form XObjects: texto, coordenadas/escopos, repetição, rotação pontual, ciclo, matriz/recursos, limites e interrupção aprovados.');

// OCR: Do realmente invocado, ordem de pintura e visibilidade conservadora.
const {imagesPDF}=await import('./images-fixture.cjs').then(r=>r.default);
const imagemPagina=async mode=>(await PDFText.openImages(Uint8Array.from(imagesPDF(mode)))).page(1);
const usada=await imagemPagina('unused');
assert.deepEqual(Array.from(usada.images,i=>i.data[0]),[30]);
assert.equal(usada.x0,10);assert.equal(usada.y0,10);assert.equal(usada.width,290);assert.equal(usada.height,290);
const ordem=await imagemPagina('ordered');
assert.deepEqual(Array.from(ordem.images,i=>i.data[0]),[30,255,30,90]);
assert.equal(ordem.images[1].width,1); // imagem de 1 pixel pode cobrir página
assert.deepEqual(Array.from(ordem.images[3].ctm),[40,0,0,40,120,130]);
assert.deepEqual(JSON.parse(JSON.stringify(ordem.images[3].clips)),[[[110,120],[210,120],[210,220],[110,220]]]);
const recorte=await imagemPagina('clip');
assert.deepEqual(JSON.parse(JSON.stringify(recorte.images[0].clips)),[[[20,20],[60,20],[60,60],[20,60]]]);
assert.equal((await imagemPagina('offcrop')).images.length,0);
assert.equal((await imagemPagina('alpha0')).images.length,0);
assert.deepEqual(Array.from((await imagemPagina('alphaReset')).images,i=>i.data[0]),[30]);
for(const [modo,motivo] of [
 ['vector',/pintura vetorial posterior/],['unknownclip',/visibilidade\/recorte/],['layer',/camada opcional/],
 ['mask',/máscara\/transparência/],['cycle',/ciclo de formulário/],['badmatrix',/matriz de formulário inválida/],
 ['limit',/limite de 64 imagens/],['annotation',/anotação\/tarja/],['missing',/XObject invocado não localizado/],['inline',/imagem inline/]
]){
 const p=await imagemPagina(modo);
 assert(p.ocrBloqueado,modo);assert.equal(p.images.length,0,modo);assert.match(p.avisos.join(' '),motivo);
}
console.log('OCR imagens: Do usado, ordem/repetição, 1px, Form/BBox, CropBox, opacidade zero e bloqueios seguros aprovados.');

// Triagem opt-in por área visível e resolução, antes da decodificação.
const {mixedCandidatePDF}=await import('./images-fixture.cjs').then(r=>r.default);
async function candidatoMisto(modo){
 const doc=await PDFText.openImages(Uint8Array.from(mixedCandidatePDF(modo)));
 return doc.page(1,{somenteImagemGrande:true});
}
for(const modo of ['large','rotated']){
 const p=await candidatoMisto(modo);assert.equal(p.images.length,1,modo);assert(!p.ocrIgnorado,modo);
}
for(const modo of ['small','clipped','repeated','lowres']){
 const p=await candidatoMisto(modo);assert.equal(p.images.length,0,modo);assert.equal(p.ocrIgnorado,'sem-imagem-grande',modo);
}
const bloqueadoMisto=await candidatoMisto('blocked');
assert(bloqueadoMisto.ocrBloqueado);assert.match(bloqueadoMisto.avisos.join(' '),/pintura vetorial posterior/);
const pPequenoPadrao=await(await PDFText.openImages(Uint8Array.from(mixedCandidatePDF('small')))).page(1);
assert.equal(pPequenoPadrao.images.length,1,'triagem extra não afeta OCR padrão de página escaneada');
console.log('OCR misto opt-in: 25% de área visível, ≥40 mil pixels, recorte, rotação, repetição, bloqueio e padrão aprovados.');

// Hífen duro pode ser composto verdadeiro; fonte/posição/número ambíguos não se juntam.
const {hifensPDF,original}=await import('./hifens-fixture.cjs').then(r=>r.default);
const hDoc=await PDFText.extract(Uint8Array.from(hifensPDF()));
const H=ctx.Hifens;
const rawH=hDoc.pages.map(p=>p.lines.map(l=>l.text).join('\n')).join('\n\n');
assert.equal(rawH,original);
const hText=modo=>hDoc.pages.map(p=>H.reconstruir(p.lines,modo,H.stats(modo))).join('\n\n');
const conservador=hText('conservador'),heuristico=hText('heuristico');
assert.match(conservador,/ar-condicionado\nvídeo-porteiro\ncons-trução\nconstrução\nguarda-chuva/);
assert.match(heuristico,/arcondicionado\nvídeoporteiro\nconstrução\nconstrução\nguardachuva/);
for(const t of [conservador,heuristico]){
 assert.match(t,/220-\n240 V/);assert.match(t,/GZ-\n4/);
 assert.match(t,/manual-\ncapítulo/);assert.match(t,/título-\ngrande/);
 assert.match(t,/coluna-\noutra/);assert.match(t,/fim-\n\nseguinte/);
}
assert.equal(hText('original'),original);
const manual=hDoc.pages[0].lines.find(l=>l.text==='manual-'),capitulo=hDoc.pages[0].lines.find(l=>l.text==='capítulo');
assert.notEqual(manual.fonte,capitulo.fonte);assert.equal(manual.size,capitulo.size);
const linhaA={fonte:1,size:12,y:100,cells:[{x:40}],parts:[{x:40}]},linhaB={...linhaA,y:85};
assert.equal(H.unir('ar\u2011','condicionado',linhaA,linhaB,'heuristico',H.stats('heuristico')),'ar\u2011condicionado');
assert.equal(H.unir('ar\u2010','condicionado',linhaA,linhaB,'conservador',H.stats('conservador')),'ar\u2010condicionado');
assert.equal(H.unir('cons\u00AD','trução',linhaA,linhaB,'conservador',H.stats('conservador')),'construção');
assert.equal(H.unir('ar-','condicionado',linhaA,{...linhaB,fonte:null},'conservador'),null);
assert.equal(H.unir('ar-','condicionado',linhaA,linhaB,'original'),null);
assert.equal(H.unir('10-','20',linhaA,linhaB,'heuristico'),null);
console.log('Hífens: compostos, suave/não separável, opção original byte a byte, números, fonte/tamanho/coluna e página aprovados.');

// PDF 32000-1 Annex D.2: declared simple encodings, no guessed Unicode.
const {encodedPDF}=await import('./cmap-fixture.cjs').then(r=>r.default);
for(const [fixture,wanted,missing] of [
 [encodedPDF('8E8D87DB','/MacRomanEncoding'),'éçá¤',0],
 [encodedPDF('41CA42AD43','/MacRomanEncoding'),'A\u00A0B�C',1],
 [encodedPDF('DB','<< /BaseEncoding /MacRomanEncoding /Differences [219 /Euro] >>'),'€',0],
 [encodedPDF('418E','<< /BaseEncoding /MacRomanEncoding /Differences [65 /B] >>'),'Bé',0],
 [encodedPDF('27AEAF','/StandardEncoding'),'’ﬁﬂ',0],
 [encodedPDF('27AEAF'),'’ﬁﬂ',0],
 [encodedPDF('4127','<< /Differences [65 /B] >>'),'B’',0],
 [encodedPDF('41A042AD4381','/WinAnsiEncoding'),'A\u00A0B\u00ADC•',0],
 [encodedPDF('41','/MacExpertEncoding'),'�',1],
 [encodedPDF('41','/UnknownEncoding'),'�',1],
 [encodedPDF('41','<< /BaseEncoding /WinAnsiEncoding /Differences [65 /UnknownGlyph] >>'),'�',1],
 [encodedPDF('41','<< /BaseEncoding /WinAnsiEncoding /Differences [65 /B 65 /C] >>'),'�',1],
 [encodedPDF('4142','<< /BaseEncoding /WinAnsiEncoding /Differences [65 /A.alt /f_i] >>'),'Afi',0],
 [encodedPDF('41','<< /BaseEncoding /WinAnsiEncoding /Differences [-1 /B 256 /C] >>'),'A',0],
 [encodedPDF('414243','<< /BaseEncoding /WinAnsiEncoding /Differences [65 /B] >>',{unicode:'2 beginbfchar\n<41> <005A>\n<43> <D800>\nendbfchar'}),'ZB�',1],
 [encodedPDF('41','',{embedded:true}),'�',1],
 [encodedPDF('41','',{base:'Symbol',flags:4}),'�',1]
]){
 const p=(await PDFText.extract(Uint8Array.from(fixture))).pages[0];
 assert.equal(p.lines.map(x=>x.text).join('\n'),wanted);
 if(missing)assert.match(p.falhas.join(' '),new RegExp(missing+' código\\(s\\) de fonte sem mapeamento Unicode confiável'));
 else assert.equal(p.falhas.length,0);
}
assert.equal(PDFText._glyph('uni00A0'),'\u00A0');
assert.equal(PDFText._glyph('A_UnknownGlyph'),'');
console.log('Encodings MacRoman/Standard/WinAnsi, diferenças, ToUnicode prioritário e fontes desconhecidas aprovados.');

// PDF 32000-1 §9.7.5.2 Table 118: explicit Unicode codes, never inferred CIDs.
const {unicodeCMapPDF}=await import('./cmap-fixture.cjs').then(r=>r.default);
const cmapCases=[
 ['4E2DD840DC210041','UniCNS-UTF16-H',{},'中𠀡A',0,3],
 ['0041D840DC210042','UniCNS-UTF16-V',{},'A𠀡B',0,3],
 ['0041D8400042DC210043FF','UniCNS-UTF16-H',{},'A�B�C�',3,3],
 ['0041D840DC210042','UniCNS-UCS2-H',{},'A��B',2,2],
 ['4E2D0041','UniCNS-UCS2-V',{},'中A',0,2],
 ['4E2D','UniGB-UTF16-H',{ordering:'GB1'},'中',0,1],
 ['65E5','UniJIS-UCS2-HW-H',{ordering:'Japan1'},'日',0,1],
 ['D55C','UniKS-UTF16-V',{ordering:'Korea1'},'한',0,1],
 ['00410042','Untrusted-UCS2-H',{},'��',2,0],
 ['0041','UniGB-UCS2-H',{},'�',1,0],
 ['0041','UniCNS-UCS2-H',{registry:'Fixture'},'�',1,0],
 ['0041','Identity-H',{},'�',1,0],
 ['0041','GBK-EUC-H',{ordering:'GB1'},'�',1,0],
 ['0041','UniCNS-UTF16-H-extra',{},'�',1,0],
 ['0041D840DC210042','UniCNS-UTF16-H',{unicode:'2 begincodespacerange\n<0000> <D7FF>\n<D800DC00> <DBFFDFFF>\nendcodespacerange\n2 beginbfchar\n<0041> <005A>\n<D840DC21> <0043>\nendbfchar'},'ZC�',1,0],
 ['0041','Untrusted-UCS2-H',{unicode:'1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n1 beginbfchar\n<0041> <0042>\nendbfchar'},'B',0,0]
];
for(const [raw,enc,opts,expected,missing,direct] of cmapCases){
 const p=(await PDFText.extract(Uint8Array.from(unicodeCMapPDF(raw,enc,opts)))).pages[0];
 assert.equal(p.lines.map(x=>x.text).join('\n'),expected,enc+' '+raw);
 assert.equal(p.codigosUnicodeDiretos,direct);
 if(missing)assert.match(p.falhas.join(' '),new RegExp(missing+' código\\(s\\) de fonte sem mapeamento Unicode confiável'));
 else assert.equal(p.falhas.length,0);
}
const unicodeNote=provenance({pages:[pg(1,{codigosUnicodeDiretos:3})],numPages:1},null,null,[]);
assert.equal(unicodeNote.parcial,false);assert.match(unicodeNote.nota,/encoding Unicode predefinido/);assert.match(unicodeNote.nota,/glifos\/CIDs, avanços e ordem vertical não verificados/);
console.log('CMap Unicode Type0: nomes Table 118, coleção, UCS-2/UTF-16BE, surrogate inválido, ToUnicode e CIDs não presumidos aprovados.');

// /Redact explícito é intenção de ocultação: não ler conteúdo, OCR, nem tentar reconstruir região.
const {redactPDF}=await import('./images-fixture.cjs').then(r=>r.default);
for(const mode of ['ref','direct','arrayRef','escapedName','subtypeRef','singular','invalidRect','noImage','corruptContent']){
 const fixture=Uint8Array.from(redactPDF(mode));
 const r=await PDFText.extract(fixture),p=r.pages[0],control=r.pages[1];
 assert.equal(r.numPages,2);
 assert.equal(p.redacaoBloqueada,true,mode);assert.equal(p.lines.length,0,mode);
 assert.equal(p.falhas.length,1,mode);assert.match(p.falhas[0],/anotação\/tarja de ocultação \(\/Redact\) explícita/);
 assert.equal(control.lines.map(x=>x.text).join('\n'),'Pagina de controle sem anotacao, texto publico ficticio.');
 assert.equal(control.redacaoBloqueada,undefined);
 const imagens=await PDFText.openImages(fixture);
 for(const somenteImagemGrande of [false,true]){
  const ocr=await imagens.page(1,{somenteImagemGrande});
  assert(ocr.ocrBloqueado&&ocr.redacaoBloqueada,mode);assert.equal(ocr.images.length,0,mode);
  assert.match(ocr.avisos.join(' '),/Texto e OCR não extraídos/);
 }
 assert.equal((await imagens.page(2)).images.length,0);
}
for(const mode of ['unreferenced','otherAnnot','invisible']){
 const f=Uint8Array.from(redactPDF(mode)),p=(await PDFText.extract(f)).pages[0];
 assert(!p.redacaoBloqueada,mode);assert(p.lines.length>0,mode);assert.equal(p.falhas.length,0,mode);
}
const sel=await PDFText.extract(Uint8Array.from(redactPDF()),{pages:new Set([2])});
assert.equal(sel.pages.length,1);assert.equal(sel.pages[0].n,2);assert(!sel.pages[0].redacaoBloqueada);
const only=await PDFText.extract(Uint8Array.from(redactPDF('ref',true)));
assert.equal(only.numPages,1);assert(only.pages[0].redacaoBloqueada);assert.equal(only.pages[0].lines.length,0);
const info=provenance({pages:[{n:1,lines:[],redacaoBloqueada:true},pg(2)],numPages:2},null,new Set([1,2]),[]);
assert(info.parcial);assert.match(info.nota,/Páginas omitidas integralmente.*: 1\./);
assert.match(info.nota,/Páginas processadas pelo extrator: 2 \(1 de 2/);
assert(!info.nota.includes('Páginas sem texto extraído: 1'));
assert.match(info.nota,/não verifica anonimização nem detecta todas as tarjas/);
console.log('Redact explícito: 9 formas e fluxos inválidos omitidos antes de texto/OCR; controles sem anotação, seleção e camada OCR invisível preservados.');

// Referência cruzada atual, não varredura de páginas ou revisões antigas.
const {incremental,orphan,xrefStreamPDF,hybridPDF,embeddedHeaderPDF,incrementalStreamPDF,ambiguousPDF,overlapPDF,linearIndexPDF,current,old}=await import('./xref-fixture.cjs').then(r=>r.default);
for(const f of [incremental(),incremental('sameRoot'),orphan(),xrefStreamPDF(),hybridPDF(),embeddedHeaderPDF(),incrementalStreamPDF(),linearIndexPDF()]){
 const b=Uint8Array.from(f),r=await PDFText.extract(b);
 assert.equal(r.numPages,1);
 const actual=r.pages[0].lines.map(l=>l.text).join('\n');
 assert.equal(actual,current);assert(!actual.includes(old));assert.equal(r.pages[0].falhas.length,0);
 const imgs=await PDFText.openImages(b);assert.equal(imgs.numPages,1);assert.equal((await imgs.page(1)).images.length,0);
}
for(const mode of ['freed','generation']){
 const b=Uint8Array.from(incremental(mode)),r=await PDFText.extract(b);
 assert.equal(r.pages[0].lines.length,0);assert.match(r.pages[0].falhas.join(' '),/Referência de conteúdo ausente/);
 const imgs=await PDFText.openImages(b),p=await imgs.page(1);
 assert(p.ocrBloqueado);assert.equal(p.images.length,0);
}
for(const f of [incremental('missingRoot'),incremental('cycle'),orphan('badRoot'),orphan('badKid'),xrefStreamPDF('freeCompressed'),xrefStreamPDF('wrongIndex'),xrefStreamPDF('unknownType'),xrefStreamPDF('truncated'),ambiguousPDF('fakeEOF'),ambiguousPDF('duplicateRoot'),ambiguousPDF('badOffset'),ambiguousPDF('badParent'),overlapPDF()]){
 const b=Uint8Array.from(f),error=e=>e.code==='pdf-xref-unconfirmed';
 await assert.rejects(PDFText.extract(b),error);
 await assert.rejects(PDFText.openImages(b),error);
}
await assert.rejects(PDFText.extract(Uint8Array.from(orphan('empty'))),/Nenhuma página legível/);
await assert.rejects(PDFText.openImages(Uint8Array.from(orphan('empty'))),/Nenhuma página legível/);
console.log('Xref atual: clássico, stream/ObjStm, híbrido, revisões atuais, objetos livres/geração, raiz/ciclo/EOF ambíguos e páginas órfãs aprovados.');

// Standard Security Handler: bit 5 explícito, não impressão/bit 10 ou OCR como alternativa.
const perms=JSON.parse(fs.readFileSync(new URL('./permissoes.json',import.meta.url),'utf8'));
function pdfPerm(key){return Uint8Array.from(Buffer.from(perms[key],'base64'));}
for(const name of ['rc4_40_permitido','rc4_128_permitido','aes128_permitido','copia_sem_acessibilidade','negativo']){
 const f=pdfPerm(name),p=(await PDFText.extract(f)).pages[0];
 assert.equal(p.lines.map(l=>l.text).join('\n'),'CONTEUDO FICTICIO DE TESTE');
 assert.equal(p.falhas.length,0);
 const imgs=await PDFText.openImages(f);assert.equal(imgs.numPages,1);
}
for(const name of ['rc4_40_proibido','rc4_128_proibido','aes128_proibido','acessibilidade_apenas','proibido_sem_acessibilidade','imagem_proibida']){
 const f=pdfPerm(name),denied=e=>e.code==='encrypted-extraction-denied'&&/não autoriza a extração geral/.test(e.message);
 await assert.rejects(PDFText.extract(f),denied);
 await assert.rejects(PDFText.openImages(f),denied);
}
for(const name of ['flags_invalidas','sem_p','p_fora_limite']){
 const f=pdfPerm(name),uncertain=e=>e.code==='encrypted-permissions-unconfirmed'&&/permissões de extração/.test(e.message.toLowerCase());
 await assert.rejects(PDFText.extract(f),uncertain);
 await assert.rejects(PDFText.openImages(f),uncertain);
}
const imageAllowed=await PDFText.openImages(pdfPerm('imagem_permitida'));
const imagePg=await imageAllowed.page(1);assert.equal(imagePg.images.length,1);assert.equal(imagePg.images[0].width,250);
console.log('Permissões PDF: RC4 R2/R3, AES R4, P assinado/sem sinal, bit 5 separado de bit 10, imagem e P inválido; extração/OCR recusados quando proibidos/incertos.');

// Preparação cooperativa: timer real deve rodar no estágio ainda em curso,
// nenhuma página/exportação antes de xref e árvore integralmente validados.
const {manyObjectsPDF,manyCompressedPDF,manyPagesPDF,paddedPDF}=await import('./xref-fixture.cjs').then(r=>r.default);
const many=Uint8Array.from(manyObjectsPDF()),compressedMany=Uint8Array.from(manyCompressedPDF()),treeMany=Uint8Array.from(manyPagesPDF()),padded=Uint8Array.from(paddedPDF());
assert(many.length<1e6&&compressedMany.length<1e6&&treeMany.length<1e6&&padded.length<3e6);
async function cancelarEtapa(f,etapa,min,open=false){
 let requested=false,fired=false,pages=0;
 const opts={cancelado:()=>fired,onPage:()=>pages++,onPreparacao:(e,n)=>{
  if(e===etapa&&n>=min&&!requested){requested=true;setTimeout(()=>{fired=true;},0);}
 }};
 const promise=open?PDFText.openImages(f,opts):PDFText.extract(f,opts);
 await assert.rejects(promise,e=>e.code==='pdf-preparation-canceled');
 assert(requested&&fired,etapa);assert.equal(pages,0,etapa);
}
for(const [f,e,min] of [
 [padded,'Preparando arquivo',2*1024*1024],
 [many,'Lendo referência cruzada',512],
 [compressedMany,'Lendo referência cruzada',512],
 [many,'Indexando objetos atuais',512],
 [many,'Validando posições',1024],
 [compressedMany,'Agrupando objetos comprimidos',1024],
 [compressedMany,'Lendo índice de objetos comprimidos',512],
 [compressedMany,'Expandindo objetos comprimidos',512],
 [treeMany,'Validando árvore de páginas',256],
 [many,'Lendo mapas de fontes',512]
])await cancelarEtapa(f,e,min);
await cancelarEtapa(many,'Indexando objetos atuais',512,true);
let early=false,earlyPages=0;setTimeout(()=>{early=true;},0);
await assert.rejects(PDFText.extract(many,{cancelado:()=>early,onPage:()=>earlyPages++}),e=>e.code==='pdf-preparation-canceled');
assert(early);assert.equal(earlyPages,0);
const stages=[];
const resume=await PDFText.extract(many,{onPreparacao:(e,n,total)=>stages.push([e,n,total])});
assert.equal(resume.pages[0].lines.map(l=>l.text).join('\n'),current);
assert(stages.some(([e,n])=>e==='Indexando objetos atuais'&&n>=512));assert.equal(stages.at(-1)[0],'Preparação concluída');
const compResume=await PDFText.extract(compressedMany);assert.equal(compResume.pages[0].lines.map(l=>l.text).join('\n'),current);
const treeResume=await PDFText.extract(treeMany,{pages:new Set([1,700])});assert.equal(treeResume.numPages,700);assert.deepEqual(Array.from(treeResume.pages,p=>p.n),[1,700]);
await assert.rejects(PDFText.extract({length:512*1024*1024+1}),/limite de 512 MB/);
console.log('Preparação responsiva: 11 etapas/API OCR canceladas por timer real, sem página parcial; nova leitura normal, árvore completa selecionada e limite sem alocar arquivo gigante.');

// PDF 32000-1 §8.11: explicit optional content without confirmed local viewer state.
const {ocgPDF,literal,normal,invisible}=await import('./ocg-fixture.cjs').then(r=>r.default);
for(const opciones of [{base:'OFF'},{base:'ON'},{catalog:false},{catalog:false,isolatedResources:true},{inline:true},{malformed:true}]){
 const f=Uint8Array.from(ocgPDF(opciones)),r=await PDFText.extract(f);
 const blocked=[1,3,4,5,6,9,10,...(opciones.inline?[11]:opciones.malformed?[11,12]:[])];
 for(const n of blocked){const x=r.pages[n-1];assert(x.camadasBloqueada,JSON.stringify([opciones,n,x.falhas]));assert.equal(x.lines.length,0);assert.equal(x.glifosRecuperados,0);assert.equal(x.codigosUnicodeDiretos,0);}
 assert.equal(r.pages[1].lines.map(l=>l.text).join('\n'),normal);
 assert.equal(r.pages[6].lines.map(l=>l.text).join('\n'),invisible);
 assert.equal(r.pages[7].lines.map(l=>l.text).join('\n'),'Este texto contem /OC como literal.');
 assert(!JSON.stringify(r).includes(literal));
 const im=await PDFText.openImages(f);
 for(const n of blocked){const x=await im.page(n);assert(x.camadasBloqueada,JSON.stringify([opciones,n,x.avisos]));assert(x.ocrBloqueado);assert.equal(x.images.length,0);}
 const ok=await im.page(2);assert.equal(ok.images.length,1);assert(!ok.camadasBloqueada);
 const selected=await PDFText.extract(f,{pages:new Set([2,7,8])});assert(selected.pages.every(p=>!p.camadasBloqueada&&p.falhas.length===0));
 const note=provenance(r,null,null,[]);
 assert(note.parcial);assert.match(note.nota,opciones.inline?/Páginas omitidas por camada opcional.*: 1, 3–6, 9–11/:opciones.malformed?/Páginas omitidas por camada opcional.*: 1, 3–6, 9–12/:/Páginas omitidas por camada opcional.*: 1, 3–6, 9–10/);
 assert(!note.nota.includes(literal));assert(!note.nota.includes('Páginas sem texto extraído: 1'));
}
console.log('OCG/OCMD: estados ON/OFF não inferidos, BDC/escape, Form/Image/annot, nested e inline incerto omitidos; páginas normais, /OC literal, OCR invisível e imagem comum preservados.');

// Page /Rotate (clockwise, inherited): visual order, not stream order.
const {rotationPDF}=await import('./rotate-fixture.cjs').then(r=>r.default);
for(const [rot,opts,expected] of [
 [0,{},0],[90,{},90],[180,{},180],[270,{},270],[-90,{},270],[450,{},90],
 [90,{inherited:false},90],[270,{parentRotate:90,childRotate:270},270],
 [0,{parentRotate:90,childRotate:0},0],[90,{crop:true},90],
 [180,{form:true},180],[270,{form:true,crop:true},270]
]){
 const r=await PDFText.extract(Uint8Array.from(rotationPDF(rot,opts))),p=r.pages[0];
 assert.deepEqual(Array.from(p.lines,l=>l.text),['ALFA BETA','SEGUNDA LINHA'],JSON.stringify([rot,opts]));
 assert.equal(p.rotacaoAplicada,expected);assert(!p.orientacaoAmbigua);assert.equal(p.falhas.length,0);
 if(expected){assert.equal(p.lines[0].y,350);assert.equal(p.lines[0].parts[0].x,40);}
 assert.equal(provenance(r,null,null,[]).nota,'');
}
for(const [rot,opts,expected] of [
 [90,{ambiguous:true},['SEGUNDA LINHA','BETA','ALFA']],
 [180,{mixed:true},['SEGUNDA LINHA','BETA','ALFA']],
 [90,{parentRotate:45},['SEGUNDA LINHA','BETA','ALFA']],
 [90,{vertical:true},['B','A']]
]){
 const r=await PDFText.extract(Uint8Array.from(rotationPDF(rot,opts))),p=r.pages[0];
 assert(p.orientacaoAmbigua,JSON.stringify([rot,opts,p.falhas]));
 assert.equal(p.rotacaoAplicada,0);assert.deepEqual(Array.from(p.lines,l=>l.text),expected);
 assert.match(p.falhas.join(' '),/ordem do fluxo/);
 const note=provenance(r,null,null,[]);assert(note.parcial);assert.match(note.nota,/rotação\/orientação visual não confirmada/);
}
console.log('Rotate página: 0/90/180/270, herança/override, negativos/450, CropBox, Form e ordem visual; matriz vertical/mista/inválida mantém sequência literal e avisa.');
const cropInvalid=(await PDFText.extract(Uint8Array.from(rotationPDF(270,{invalidBox:true})))).pages[0];
assert(cropInvalid.recorteBloqueado);assert.equal(cropInvalid.lines.length,0);assert.match(cropInvalid.falhas.join(' '),/CropBox/);

// Advance measured by horizontal projection Tm*CTM, not sqrt(determinant).
const {spacingPDF,cases:spacingCases}=await import('./spacing-fixture.cjs').then(r=>r.default);
for(const [mode,c] of Object.entries(spacingCases)){
 const p=(await PDFText.extract(Uint8Array.from(spacingPDF(mode)))).pages[0];
 assert.deepEqual(Array.from(p.lines,l=>l.text),[c.expected],mode);
 assert.equal(p.lines[0].parts[0].x,c.x,mode);
 assert(Math.abs(p.lines[0].parts.at(-1).xEnd-c.end)<1e-6,mode);
 assert.equal(p.lines[0].size,c.size,mode);
 assert.equal(p.falhas.length,0,mode);
}
console.log('Avanço CTM/Tm/Tz: 11 fixtures de posição/limiares, contiguidade, intervalos, TJ, Tc, espaços literais, controle normal e Rotate; sem inferir letras.');

// PDF 32000-1 Table 30 /CropBox and Table 122 FontBBox, conservative:
const {cropPDF,marker:cropHidden,inside:cropInside,ocr:cropOcr}=await import('./crop-fixture.cjs').then(r=>r.default);
for(const mode of ['outside','crossing','nearEdge','missingBBox','missingWidths','invalid','stroke','malformed','badNumber','badHex','formOutside','brokenStream','cidOutside','cidVertical','cidWidthsBad']){
 const f=Uint8Array.from(cropPDF(mode)),r=await PDFText.extract(f),p=r.pages[0];
 assert(p.recorteBloqueado,JSON.stringify([mode,p.falhas,p.lines]));assert.equal(p.lines.length,0);assert.equal(p.glifosRecuperados,0);assert.equal(p.codigosUnicodeDiretos,0);
 const note=provenance(r,null,null,[]);assert(note.parcial);assert.match(note.nota,/Páginas omitidas por CropBox reduzido ou inválido.*: 1/);
 assert(!JSON.stringify(r).includes(cropHidden));assert(!note.nota.includes(cropHidden));assert(!note.nota.includes('Páginas sem texto extraído: 1'));
}
for(const [mode,wanted] of [['inside',cropInside],['formInside',cropInside],['invisible',cropOcr],['cidInside','AB']]){
 const p=(await PDFText.extract(Uint8Array.from(cropPDF(mode)))).pages[0];assert(!p.recorteBloqueado,JSON.stringify([mode,p.falhas]));
 assert.equal(p.lines.map(l=>l.text).join('\n'),wanted);assert.equal(p.falhas.length,0);
}
for(const mode of ['none','equal','larger']){
 const r=await PDFText.extract(Uint8Array.from(cropPDF(mode)));assert(!r.pages[0].recorteBloqueado);assert(JSON.stringify(r).includes(cropHidden));assert.equal(r.pages[0].falhas.length,0);
}
const cropTwo=await PDFText.extract(Uint8Array.from(cropPDF('twoPages')));
assert(cropTwo.pages[0].recorteBloqueado);assert.equal(cropTwo.pages[1].lines[0].text,cropInside);
const cropOnlyVisible=await PDFText.extract(Uint8Array.from(cropPDF('twoPages')),{pages:new Set([2])});
assert.equal(cropOnlyVisible.pages.length,1);assert.equal(cropOnlyVisible.pages[0].lines[0].text,cropInside);
const imageCrop=await PDFText.extract(Uint8Array.from(cropPDF('imageOnly')));assert(!imageCrop.pages[0].recorteBloqueado);
const img=await(await PDFText.openImages(Uint8Array.from(cropPDF('imageOnly')))).page(1);
assert.equal(img.images.length,1);assert.equal(img.x0,50);assert.equal(img.width,300);assert.equal(img.height,300);
// Prove the synthetic outside/crossing literal never reaches Unicode decoder.
const auditContext=vm.createContext({TextEncoder,TextDecoder,Uint8Array,Uint16Array,Uint32Array,Int32Array,DataView,Blob,Response,DecompressionStream,CompressionStream,crypto,atob,btoa,setTimeout,console,hiddenDecode:0});
const pdfjs=html.slice(html.indexOf('var PDFText ='),html.indexOf('/* tomd.js')).replace('function decodeString(font, raw) {','function decodeString(font, raw) { if(raw.includes('+JSON.stringify(cropHidden)+'))hiddenDecode++;');
vm.runInContext(pdfjs,auditContext);
for(const mode of ['outside','crossing','nearEdge','stroke','formOutside','malformed'])await auditContext.PDFText.extract(Uint8Array.from(cropPDF(mode)));
assert.equal(auditContext.hiddenDecode,0);
await auditContext.PDFText.extract(Uint8Array.from(cropPDF('none')));assert.equal(auditContext.hiddenDecode,1);
console.log('CropBox explícito: dentro/fora/cruzado, bbox/widths ausentes, Tr3, Identity-H, Form, crop inválido, páginas normais, seleção e OCR imagem preservados; marcador externo não chega ao decoder.');

// A replacement/alternative cannot be proven equivalent to the painted text.
function markedContentPDF(content){
 const objs=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 400] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>','<< /Length '+content.length+' >>\nstream\n'+content+'\nendstream','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'];
 let pdf='%PDF-1.4\n',offsets=[];
 objs.forEach((o,i)=>{offsets.push(pdf.length);pdf+=(i+1)+' 0 obj\n'+o+'\nendobj\n';});
 let start=pdf.length;pdf+='xref\n0 6\n0000000000 65535 f \n'+offsets.map(x=>String(x).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF\n';
 return Uint8Array.from(Buffer.from(pdf,'latin1'));
}
const props='<< /ActualText (ALTERNATIVA_NAO_VISUAL) /Alt (OUTRA_ALTERNATIVA) /E (EXPANSAO_NAO_VISUAL) >>';
const painted='BT /F1 12 Tf 1 0 0 1 50 250 Tm (TEXTO VISIVEL) Tj ET';
for(const [content,expected] of [
 ['/Span '+props+' BDC '+painted+' EMC','TEXTO VISIVEL'],
 ['/Span '+props+' BDC /Span '+props+' BDC '+painted+' EMC EMC','TEXTO VISIVEL'],
 ['/Span '+props+' BDC EMC','']
]){
 const r=await PDFText.extract(markedContentPDF(content));
 assert.equal(r.pages[0].lines.map(l=>l.text).join('\n'),expected);
 assert(!/ALTERNATIVA_NAO_VISUAL|OUTRA_ALTERNATIVA|EXPANSAO_NAO_VISUAL/.test(JSON.stringify(r)));
}
console.log('ActualText/Alt/E: alternativas não visuais não são usadas, simples/aninhado/vazio.');

// Table 106: mode 7 only defines clipping outlines, not painted text.
// The renderer independently confirmed q/Q hidden marker pixels equal control.
// Type3 is an exception only for structurally confirmed simple codes (Table 112).
const {clipTextPDF,marker:clipTextHidden,visible:clipTextVisible}=await import('./clip-text-fixture.cjs').then(r=>r.default);
for(const mode of ['hidden','hiddenImage','paintAfter','TJ','quote','doubleQuote','form','inherited','type3NoProc','type3NoDiff','type3BadDiff','type3BadMatrix','type3Code']){
 const r=await PDFText.extract(Uint8Array.from(clipTextPDF(mode))),p=r.pages[0];
 assert(p.textoRecorteBloqueado,JSON.stringify([mode,p.lines,p.falhas]));
 assert.equal(p.lines.length,0);assert.equal(p.glifosRecuperados,0);assert.equal(p.codigosUnicodeDiretos,0);
 const note=provenance(r,null,null,[]);assert(note.parcial);assert.match(note.nota,/Páginas omitidas por texto usado como recorte \(Tr 7\).*: 1/);
 assert(!JSON.stringify(r).includes(clipTextHidden));assert(!note.nota.includes(clipTextHidden));assert(!note.nota.includes('Páginas sem texto extraído: 1'));
}
for(const mode of ['mode0','mode1','mode2','mode3','mode4','mode5','mode6']){
 const p=(await PDFText.extract(Uint8Array.from(clipTextPDF(mode)))).pages[0];
 assert(!p.textoRecorteBloqueado,mode);assert.deepEqual(Array.from(p.lines,l=>l.text),[clipTextHidden,clipTextVisible],mode);
}
for(const mode of ['unused','empty','unusedForm','literal','type3','type3Mode0','type3Image']){
 const p=(await PDFText.extract(Uint8Array.from(clipTextPDF(mode)))).pages[0];
 assert(!p.textoRecorteBloqueado,JSON.stringify([mode,p.falhas]));
 const expected=mode.startsWith('type3')?'A':mode==='literal'?'TEXTO 7 Tr LITERAL':clipTextVisible;
 assert.equal(p.lines.map(l=>l.text).join('\n'),expected,mode);
}
const clipTwo=await PDFText.extract(Uint8Array.from(clipTextPDF('twoPages')));
assert(clipTwo.pages[0].textoRecorteBloqueado);assert.equal(clipTwo.pages[1].lines[0].text,clipTextVisible);
const clipRange=await PDFText.extract(Uint8Array.from(clipTextPDF('twoPages')),{pages:new Set([2])});
assert.equal(clipRange.pages[0].n,2);assert.equal(clipRange.pages[0].lines[0].text,clipTextVisible);
for(const mode of ['hiddenImage','form','TJ','quote','doubleQuote','type3NoProc','type3NoDiff','type3BadDiff','type3BadMatrix','type3Code']){
 const im=await(await PDFText.openImages(Uint8Array.from(clipTextPDF(mode)))).page(1);
 assert(im.ocrBloqueado,JSON.stringify([mode,im.avisos]));assert.equal(im.images.length,0);
 assert(im.textoRecorteBloqueado,JSON.stringify([mode,im.avisos]));
}
const inheritedImg=await(await PDFText.openImages(Uint8Array.from(clipTextPDF('inherited')))).page(1);assert(inheritedImg.ocrBloqueado);assert.equal(inheritedImg.images.length,0);
const type3Img=await(await PDFText.openImages(Uint8Array.from(clipTextPDF('type3Image')))).page(1);
assert(!type3Img.textoRecorteBloqueado);assert.equal(type3Img.images.length,1);
// The synthetic marker never reaches the Unicode decoder for clipping-only modes.
const clipCtx=vm.createContext({TextEncoder,TextDecoder,Uint8Array,Uint16Array,Uint32Array,Int32Array,DataView,Blob,Response,DecompressionStream,CompressionStream,crypto,atob,btoa,setTimeout,console,markerDecodes:0});
const clipJs=html.slice(html.indexOf('var PDFText ='),html.indexOf('/* tomd.js')).replace('function decodeString(font, raw) {','function decodeString(font, raw) { if(raw.includes('+JSON.stringify(clipTextHidden)+'))markerDecodes++;');
vm.runInContext(clipJs,clipCtx);
for(const mode of ['hidden','hiddenImage','paintAfter','TJ','quote','doubleQuote','form','inherited'])await clipCtx.PDFText.extract(Uint8Array.from(clipTextPDF(mode)));
assert.equal(clipCtx.markerDecodes,0);
await clipCtx.PDFText.extract(Uint8Array.from(clipTextPDF('mode0')));assert.equal(clipCtx.markerDecodes,1);
console.log('Tr7: recorte sem pintura/visibilidade incerta omitido antes de decoder e OCR; Type3 estrutural mapeado, Tr3 legítimo, modos 0–6, vazio/não usado, Form e seleção preservados.');

// Form BBox disjoint proof for declared geometry only, never origin-only.
const {formBBoxPDF,marker:formClipMarker,visible:formClipVisible}=await import('./form-bbox-fixture.cjs').then(r=>r.default);
for(const mode of ['outside','rotateOutside','nestedOutside','hiddenImage','afterAdvance']){
 const r=await PDFText.extract(Uint8Array.from(formBBoxPDF(mode))),p=r.pages[0];
 assert(p.formRecorteBloqueado,JSON.stringify([mode,p.falhas,p.lines]));
 assert(p.recorteBloqueado);assert.equal(p.lines.length,0);assert.equal(p.glifosRecuperados,0);
 const note=provenance(r,null,null,[]);assert(note.parcial);assert.match(note.nota,/extensão declarada de texto totalmente fora do BBox.*: 1/);
 assert(!note.nota.includes('CropBox'));assert(!JSON.stringify(r).includes(formClipMarker));
}
for(const [mode,part] of [['inside','A'],['rotateInside','A'],['nestedInside','A'],['overhang','-'],['overhangFull','-'],['base14Overhang','-'],['base14Inside','A'],['invisible','A'],['crossing','AAAA'],['unused',formClipVisible]]){
 const r=await PDFText.extract(Uint8Array.from(formBBoxPDF(mode)));assert(!r.pages[0].formRecorteBloqueado,JSON.stringify([mode,r]));
 assert(r.pages[0].lines.some(l=>l.text.includes(part)),JSON.stringify([mode,r]));
}
// Missing metrics or unsupported stroke/position do not prove exclusion.
for(const mode of ['base14Outside','stroke','malformed']){
 const r=await PDFText.extract(Uint8Array.from(formBBoxPDF(mode)));assert(!r.pages[0].formRecorteBloqueado,JSON.stringify([mode,r]));
}
const formBoth=await PDFText.extract(Uint8Array.from(formBBoxPDF('twoPages')));
assert(formBoth.pages[0].formRecorteBloqueado);assert(formBoth.pages[1].lines.some(l=>l.text.includes(formClipVisible)));
const formPage2=await PDFText.extract(Uint8Array.from(formBBoxPDF('twoPages')),{pages:new Set([2])});
assert.equal(formPage2.pages.length,1);assert.equal(formPage2.pages[0].n,2);assert(!formPage2.pages[0].formRecorteBloqueado);
const formAuditContext=vm.createContext({TextEncoder,TextDecoder,Uint8Array,Uint16Array,Uint32Array,Int32Array,DataView,Blob,Response,DecompressionStream,CompressionStream,crypto,atob,btoa,setTimeout,console,hiddenDecode:0});
vm.runInContext(html.slice(html.indexOf('var PDFText ='),html.indexOf('/* tomd.js')).replace('function decodeString(font, raw) {','function decodeString(font, raw) { if(raw.includes('+JSON.stringify(formClipMarker)+'))hiddenDecode++;'),formAuditContext);
for(const mode of ['outside','rotateOutside','nestedOutside','hiddenImage'])await formAuditContext.PDFText.extract(Uint8Array.from(formBBoxPDF(mode)));
assert.equal(formAuditContext.hiddenDecode,0);
console.log('Form BBox: caixas declaradas disjuntas, rotação/nested, overhang e Base14 normais preservados, sem inferir visibilidade por origem, paginação/nota/decoder.');
