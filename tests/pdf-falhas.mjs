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
await assert.rejects(PDFText.extract(trunc),/Nenhuma página legível/);
const invalidStream='not-a-deflate-block';
const bad='%PDF-1.4\n1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 300 400] /Contents 4 0 R >> endobj\n4 0 obj << /Length '+invalidStream.length+' /Filter /FlateDecode >> stream\n'+invalidStream+'\nendstream endobj\n%%EOF';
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
