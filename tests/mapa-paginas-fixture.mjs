// Fixture de exportação sintética; permite comparar os bytes com a V47 aprovada.
import fs from 'node:fs';
import vm from 'node:vm';
import {searchResultPDF} from './xref-fixture.cjs';
import {hifensPDF} from './hifens-fixture.cjs';
import {formsPDF} from './forms-fixture.cjs';
import {redactPDF} from './images-fixture.cjs';
export function contexto(html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8')){
 const ctx=vm.createContext({TextEncoder,TextDecoder,Uint8Array,Uint16Array,Uint32Array,Int32Array,DataView,Blob,Response,DecompressionStream,CompressionStream,crypto,atob,btoa,setTimeout,console});
 vm.runInContext(html.slice(html.indexOf('var PDFText ='),html.indexOf('/* zip.js')),ctx);
 vm.runInContext(html.slice(html.indexOf('var BuscaResultado='),html.indexOf('var Nomes =')),ctx);
 vm.runInContext(html.slice(html.indexOf('  function joinParagraphs('),html.indexOf('  function currentFormat(')),ctx);
 vm.runInContext(html.slice(html.indexOf('  var ZONA_BORDA'),html.indexOf('  /* ---- divisão em blocos')),ctx);
 return ctx;
}
const line=(text,y,size=10)=>({text,y,size,parts:[{text,x:20,xEnd:20+text.length*5,y,size}],cells:[]});
export async function cenarios(ctx){
 const extract=async f=>(await ctx.PDFText.extract(Uint8Array.from(f))).pages;
 return {
  busca:await extract(searchResultPDF()),
  hifens:await extract(hifensPDF()),
  formularios:await extract(formsPDF()),
  bloqueada:await extract(redactPDF('ref')),
  manual:[
   {n:2,lines:[line('  Alfa   café  ',730),line('continuação texto  ',710),line('fim da página dois',690)]},
   {n:4,lines:[]},
   {n:7,ocr:true,ocrMista:true,falhas:['trecho fictício parcial'],lines:[line('  Texto OCR   fictício  ',740),line('linha de referência sete',720)]},
   {n:8,redacaoBloqueada:true,lines:[],falhas:['omitida']},
   {n:9,lines:[line('Último trecho nativo',730),line('    valor  20   metros   ',710)]}
  ]
 };
}
const base={formato:'txt',optPages:false,optParas:true,optTrim:true,optBordas:false,colunas:false,hifens:'conservador'};
export const opcoes={
 txtOriginal:{...base,optParas:false,optTrim:false,hifens:'original'},
 txtPadrao:base,
 txtMarcas:{...base,optPages:true},
 txtCruMarcado:{...base,optPages:true,optTrim:false,optParas:false},
 mdPadrao:{...base,formato:'md'},
 mdMarcas:{...base,formato:'md',optPages:true},
 mdCru:{...base,formato:'md',optTrim:false},
 mdCruMarcado:{...base,formato:'md',optTrim:false,optPages:true},
 txtHeuristico:{...base,hifens:'heuristico',optPages:true},
 mdHeuristico:{...base,formato:'md',hifens:'heuristico',optPages:true},
 txtColunasBordas:{...base,colunas:true,optBordas:true},
 mdColunasBordas:{...base,formato:'md',colunas:true,optBordas:true}
};
