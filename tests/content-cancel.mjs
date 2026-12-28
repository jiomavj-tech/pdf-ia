import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {performance} from 'node:perf_hooks';
import {createHash} from 'node:crypto';
import {contentCancelPDF} from './content-cancel-fixture.cjs';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8'),base=html.slice(html.indexOf('var PDFText ='),html.indexOf('/* tomd.js'));
const env={TextEncoder,TextDecoder,Uint8Array,Uint16Array,Uint32Array,Int32Array,DataView,Blob,Response,DecompressionStream,CompressionStream,crypto,atob,btoa,setTimeout,console,performance};
const ctx=vm.createContext({...env});vm.runInContext(base,ctx);
const gold=JSON.parse(fs.readFileSync(new URL('./content-cancel-golden.json',import.meta.url),'utf8'));
assert.equal(gold.baseline,'V72');
for(const crop of [false,true]){
 const bytes=Uint8Array.from(contentCancelPDF({crop,count:120000}));
 for(const opt of [{},{cancelado:()=>false}]){
  const r=await ctx.PDFText.extract(bytes,opt);
  assert.equal(createHash('sha256').update(JSON.stringify(r)).digest('hex'),gold.hashes[crop?'crop':'normal']);
 }
}
// Instrument only the entry to the content interpreter, to schedule a real
// zero-delay event equivalent to clicking Cancel during the actual long page.
const src=base.replace('initial=initial||{};depth=depth||0;','initial=initial||{};depth=depth||0;if(depth===0)onContentStart();');
assert.notEqual(src,base);
for(const [first,crop] of [[true,false],[true,true],[false,false]]){
 let starts=0,t=0,fired=0,requested=false,progress=[];
 const c=vm.createContext({...env,onContentStart:()=>{
   starts++;if(starts===(first?2:1)){t=performance.now();setTimeout(()=>{requested=true;fired=performance.now()-t},0);}
 }});
 vm.runInContext(src,c);
 const r=await c.PDFText.extract(Uint8Array.from(contentCancelPDF({first,crop})),{cancelado:()=>requested,onPage:(done,total,n)=>progress.push(n)});
 assert(requested);assert(r.cancelado);assert.equal(r.paginaInterrompida,first?2:1);
 assert.equal(r.pages.length,first?1:0);assert.deepEqual(progress,first?[1]:[]);
 assert(!JSON.stringify(r).includes('INICIO DA PAGINA INTERROMPIVEL'));assert(!JSON.stringify(r).includes('FINAL DA PAGINA INTERROMPIVEL'));
 if(first)assert(JSON.stringify(r).includes('PRIMEIRA PAGINA COMPLETA'));
 console.log('CONTENT_CANCEL_TIMER',JSON.stringify({first,crop,timerMs:Math.round(fired),finishedPages:r.pages.length,cancelado:r.cancelado,paginaInterrompida:r.paginaInterrompida}));
}
// Cancellation during optional-content preinspection also records the
// observed page and cannot export any part as if the page were complete.
let scans=0,scanRequested=false,scanTime=0;
const scanSrc=base.replace('Doc.prototype.pageOptionalContent=async function(pg,buf,resDict,fluxoIncompleto,cancelado){','Doc.prototype.pageOptionalContent=async function(pg,buf,resDict,fluxoIncompleto,cancelado){onScanStart();');
assert.notEqual(scanSrc,base);
const scanCtx=vm.createContext({...env,onScanStart:()=>{if(++scans===2){const t=performance.now();setTimeout(()=>{scanRequested=true;scanTime=performance.now()-t},0);}}});
vm.runInContext(scanSrc,scanCtx);
const scanResult=await scanCtx.PDFText.extract(Uint8Array.from(contentCancelPDF({ocContext:true})),{cancelado:()=>scanRequested});
assert(scanRequested);assert(scanResult.cancelado);assert.equal(scanResult.paginaInterrompida,2);assert.equal(scanResult.pages.length,1);assert(!JSON.stringify(scanResult).includes('INICIO DA PAGINA INTERROMPIVEL'));
console.log('CONTENT_PREINSPECTION_CANCEL',JSON.stringify({timerMs:Math.round(scanTime),paginaInterrompida:scanResult.paginaInterrompida,finishedPages:scanResult.pages.length}));
const prov=new Function('Nomes',html.slice(html.indexOf('  function paginasEmFaixas('),html.indexOf('  function card(file,res,ocrInfo,wanted,op){'))+';return provenienciaPDF')({meta:v=>String(v).replace(/\n/g,' ')});
const note=prov({numPages:2,pages:[{n:1,lines:[{text:'PRIMEIRA PAGINA COMPLETA'}]}],cancelado:true,paginaInterrompida:2},null,null,[]);
assert(note.parcial);assert.match(note.nota,/Página 2 interrompida durante a leitura: não exportada/);assert.match(note.nota,/1 de 2/);
console.log('Cancelamento dentro do fluxo: timer real, só páginas concluídas, CropBox, 4 comparações hash de leitura completa V72 preservadas.');
