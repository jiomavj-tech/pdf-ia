import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {File} from 'node:buffer';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const src=html.slice(html.indexOf('var Nomes ='),html.indexOf('/* ocr.js'));
const context=vm.createContext({TextEncoder,TextDecoder,Uint8Array,Uint32Array,DataView,Blob,File,CompressionStream,DecompressionStream,Response,Set,console,setTimeout});
vm.runInContext(src,context);
const {MakeZip,ReadZip}=context;
const sample='%PDF-1.4\n'+'texto sintético repetido '.repeat(500);
const archive=await MakeZip.makeZip([{name:'a/relatorio.pdf',text:sample},{name:'b/relatorio.pdf',text:'%PDF-1.4 xyz'}]);
const bytes=new Uint8Array(await archive.arrayBuffer());
const entries=ReadZip.listar(bytes);
assert.equal(entries.length,2);
assert.equal(entries[0].metodo,8);
assert.equal(entries[1].metodo,0);
const good=await ReadZip.pdfsDoZip(bytes);
assert.equal(good.arquivos.length,2);
assert.equal(good.problemas.length,0);
assert.equal(good.arquivos[0].origemZip,'a/relatorio.pdf');
assert.equal(await good.arquivos[0].text(),sample);
const bad=bytes.slice(), view=new DataView(bad.buffer);
const central=view.getUint32(bytes.length-22+16,true);
view.setUint32(central+16,0,true);
const corrupt=await ReadZip.pdfsDoZip(bad);
assert.equal(corrupt.arquivos.length,1);assert.match(corrupt.problemas[0],/CRC inválido/);
const bomb=bytes.slice();new DataView(bomb.buffer).setUint32(central+24,1,true);
const exceeded=await ReadZip.pdfsDoZip(bomb);
assert.equal(exceeded.arquivos.length,1);assert.match(exceeded.problemas[0],/tamanho divergente no cabeçalho local/);
const packed=bytes.slice();new DataView(packed.buffer).setUint32(central+20,0x7fffffff,true);
assert.match((await ReadZip.pdfsDoZip(packed)).problemas[0],/dados ZIP truncados/);
const count=bytes.slice();new DataView(count.buffer).setUint16(count.length-22+10,3,true);
assert.throws(()=>ReadZip.listar(count),/contagem de catálogo ZIP divergente/);
const oversized=bytes.slice();new DataView(oversized.buffer).setUint32(central+24,257*1024*1024,true);
assert.match((await ReadZip.pdfsDoZip(oversized)).problemas[0],/excede 256 MB/);
assert.throws(()=>ReadZip.listar(bytes.slice(0,-2)),/ZIP válido/);
const dup=await MakeZip.makeZip([{name:'relatorio.pdf',text:'%PDF x'},{name:'RELATORIO.pdf',text:'%PDF y'}]);
assert.equal(ReadZip.listar(new Uint8Array(await dup.arrayBuffer()))[1].nome,'RELATORIO (2).pdf');
console.log('ZIP: compactado, armazenado, caminhos, sufixos, CRC, tamanho, truncamento e limites aprovados.');

const paths=await MakeZip.makeZip([{name:'../../a.txt',text:'x'},{name:'C:\\temp\\CON.txt',text:'y'}]);
const nomes=ReadZip.listar(new Uint8Array(await paths.arrayBuffer())).map(e=>e.nome);
assert(nomes.every(n=>!n.split('/').some(p=>p==='..'||p==='.')&&!n.includes('\\')&&!n.includes(':')));

const dividir=new Function(html.slice(html.indexOf('  function dividirEmBlocos('),html.indexOf('  var batchResults='))+';return dividirEmBlocos')();
for(const alvo of [8000,32000,100000]) for(const ext of ['.md','.txt']){
  const original='x'.repeat(alvo*4-1)+'😀'+'x'.repeat(500)+'\n\n\n    espaços preservados áéç\r\n\t  ';
  const blocks=dividir(original,alvo,'teste--bloco',ext);
  assert(blocks.length>=2);
  const zipped=new Uint8Array(await (await MakeZip.makeZip(blocks)).arrayBuffer());
  const list=ReadZip.listar(zipped);
  const bodies=await Promise.all(list.map(async i=>{
    const content=new TextDecoder('utf-8',{fatal:true}).decode(await ReadZip.extrair(zipped,i));
    assert(!content.includes('�'));return content.slice(content.indexOf('\n\n')+2);
  }));
  assert.equal(bodies.join(''),original);
  assert(bodies.every(b=>b.length>0&&b.length<=alvo*4));
}
assert.equal(dividir('pequeno',8000,'teste','.md'),null);
console.log('Blocos ZIP UTF-8: reconstrução integral, CRLF/espaços e emoji preservados.');


// APPNOTE §4.3.2, 4.3.7/9/12–16: local-central identity, bounds, descriptors/ZIP64.
const badName=bytes.slice();badName[30]^=1;
const named=await ReadZip.pdfsDoZip(badName);
assert.equal(named.arquivos.length,1);assert.match(named.problemas[0],/nome divergente/);
assert.equal(named.arquivos[0].origemZip,'b/relatorio.pdf');
const wrongFlags=bytes.slice();new DataView(wrongFlags.buffer).setUint16(6,0,true);
assert.match((await ReadZip.pdfsDoZip(wrongFlags)).problemas[0],/flags divergentes/);
const catSize=bytes.slice();new DataView(catSize.buffer).setUint32(bytes.length-22+12,1,true);
assert.throws(()=>ReadZip.listar(catSize),/catálogo ZIP.*(tamanho|truncado)/);
const wrongCounts=bytes.slice();new DataView(wrongCounts.buffer).setUint16(bytes.length-22+8,1,true);
assert.throws(()=>ReadZip.listar(wrongCounts),/contagem de catálogo ZIP/);
const overlapping=bytes.slice();const ov=new DataView(overlapping.buffer);ov.setUint32(central+20,central,true);
assert.match((await ReadZip.pdfsDoZip(overlapping)).problemas[0],/fora do membro/);
const sameOffset=bytes.slice();const sv=new DataView(sameOffset.buffer);const second=central+46+sv.getUint16(central+28,true);
sv.setUint32(second+42,0,true);const overlaps=await ReadZip.pdfsDoZip(sameOffset);
assert.equal(overlaps.arquivos.length,0);assert(overlaps.problemas.every(x=>x.includes('offset local ZIP repetido')));
const realBomb=bytes.slice();const rv=new DataView(realBomb.buffer);rv.setUint32(22,1,true);rv.setUint32(central+24,1,true);
assert.match((await ReadZip.pdfsDoZip(realBomb)).problemas[0],/excede o declarado/);
const ambiguous=new Uint8Array(bytes.length+22);ambiguous.set(bytes);
const av=new DataView(ambiguous.buffer);av.setUint16(bytes.length-2,22,true);av.setUint32(bytes.length,0x06054b50,true);
assert.throws(()=>ReadZip.listar(ambiguous),/catálogo ZIP ambíguo/);
// Fixture generator: small STORED member, optional signed/unsigned descriptors,
// local+central ZIP64 size extras, optional complete ZIP64 EOCD and digital signature.
function descriptorFixture({descriptor=true,signature=true,zip64=false,zip64end=false,digital=false}={}){
 const name=new TextEncoder().encode('sintetico.pdf'), data=new TextEncoder().encode('%PDF-1.4 teste sintético');
 const crc=MakeZip._crc32(data),flags=0x800|(descriptor?8:0);
 const local=new Uint8Array(30+name.length+(zip64?20:0)),lv=new DataView(local.buffer);
 lv.setUint32(0,0x04034b50,true);lv.setUint16(4,zip64?45:20,true);lv.setUint16(6,flags,true);
 lv.setUint32(14,descriptor?0:crc,true);
 lv.setUint32(18,zip64?0xffffffff:descriptor?0:data.length,true);lv.setUint32(22,zip64?0xffffffff:descriptor?0:data.length,true);
 lv.setUint16(26,name.length,true);lv.setUint16(28,zip64?20:0,true);local.set(name,30);
 if(zip64){let e=30+name.length;lv.setUint16(e,1,true);lv.setUint16(e+2,16,true);lv.setBigUint64(e+4,BigInt(descriptor?0:data.length),true);lv.setBigUint64(e+12,BigInt(descriptor?0:data.length),true);}
 const dd=new Uint8Array(descriptor?((signature?4:0)+(zip64?20:12)):0),dv=new DataView(dd.buffer);
 if(descriptor){let k=signature?4:0;if(signature)dv.setUint32(0,0x08074b50,true);dv.setUint32(k,crc,true);if(zip64){dv.setBigUint64(k+4,BigInt(data.length),true);dv.setBigUint64(k+12,BigInt(data.length),true);}else{dv.setUint32(k+4,data.length,true);dv.setUint32(k+8,data.length,true);}}
 const cd=new Uint8Array(46+name.length+(zip64?28:0)),cv=new DataView(cd.buffer);
 cv.setUint32(0,0x02014b50,true);cv.setUint16(4,zip64?45:20,true);cv.setUint16(6,zip64?45:20,true);cv.setUint16(8,flags,true);cv.setUint32(16,crc,true);
 cv.setUint32(20,zip64?0xffffffff:data.length,true);cv.setUint32(24,zip64?0xffffffff:data.length,true);cv.setUint16(28,name.length,true);cv.setUint16(30,zip64?28:0,true);
 cv.setUint32(42,zip64?0xffffffff:0,true);cd.set(name,46);
 if(zip64){const e=46+name.length;cv.setUint16(e,1,true);cv.setUint16(e+2,24,true);cv.setBigUint64(e+4,BigInt(data.length),true);cv.setBigUint64(e+12,BigInt(data.length),true);cv.setBigUint64(e+20,0n,true);}
 const sig=new Uint8Array(digital?9:0);if(digital){const v=new DataView(sig.buffer);v.setUint32(0,0x05054b50,true);v.setUint16(4,3,true);sig.set([1,2,3],6);}
 const off=local.length+data.length+dd.length,cdSize=cd.length+sig.length;
 const z64=new Uint8Array(zip64end?76:0);
 if(zip64end){const v=new DataView(z64.buffer);v.setUint32(0,0x06064b50,true);v.setBigUint64(4,44n,true);v.setUint16(12,45,true);v.setUint16(14,45,true);v.setBigUint64(24,1n,true);v.setBigUint64(32,1n,true);v.setBigUint64(40,BigInt(cdSize),true);v.setBigUint64(48,BigInt(off),true);v.setUint32(56,0x07064b50,true);v.setBigUint64(64,BigInt(off+cdSize),true);v.setUint32(72,1,true);}
 const end=new Uint8Array(22),ev=new DataView(end.buffer);ev.setUint32(0,0x06054b50,true);ev.setUint16(8,zip64end?0xffff:1,true);ev.setUint16(10,zip64end?0xffff:1,true);ev.setUint32(12,zip64end?0xffffffff:cdSize,true);ev.setUint32(16,zip64end?0xffffffff:off,true);
 const all=new Uint8Array(off+cdSize+z64.length+22);let at=0;for(const chunk of [local,data,dd,cd,sig,z64,end]){all.set(chunk,at);at+=chunk.length;}
 return {all,off,data,ddStart:local.length+data.length,ddLength:dd.length,z64Start:off+cdSize};
}
for(const options of [
 {},{signature:false},{zip64:true},{zip64:true,signature:false},{zip64:true,zip64end:true},{zip64end:true,digital:true},
 {descriptor:false,zip64:true,zip64end:true},{descriptor:false,digital:true}
]){
 const f=descriptorFixture(options),r=await ReadZip.pdfsDoZip(f.all);
 assert.equal(r.arquivos.length,1,JSON.stringify([options,r.problemas]));
 assert.deepEqual(new Uint8Array(await r.arquivos[0].arrayBuffer()),f.data);
 assert.equal(r.problemas.length,0);
}
const brokenDescriptor=descriptorFixture();brokenDescriptor.all[brokenDescriptor.ddStart+4]^=1;
assert.match((await ReadZip.pdfsDoZip(brokenDescriptor.all)).problemas[0],/data descriptor ZIP/);
const missingDescriptor=descriptorFixture();missingDescriptor.all.fill(0,missingDescriptor.ddStart,missingDescriptor.ddStart+missingDescriptor.ddLength);
assert.match((await ReadZip.pdfsDoZip(missingDescriptor.all)).problemas[0],/data descriptor ZIP/);
const broken64=descriptorFixture({zip64:true,zip64end:true});
new DataView(broken64.all.buffer).setBigUint64(broken64.z64Start+4,45n,true);
assert.throws(()=>ReadZip.listar(broken64.all),/fim do catálogo ZIP64/);
const broken64extra=descriptorFixture({zip64:true});
new DataView(broken64extra.all.buffer).setUint16(broken64extra.off+46+'sintetico.pdf'.length,2,true);
assert.match((await ReadZip.pdfsDoZip(broken64extra.all)).problemas[0],/extra field ZIP64 ausente/);
const ambig32=descriptorFixture({zip64end:true});
new DataView(ambig32.all.buffer).setUint16(ambig32.all.length-22+10,2,true);
assert.throws(()=>ReadZip.listar(ambig32.all),/catálogos ZIP e ZIP64 divergentes/);
// Count rejected before touching any names, without creating 65k files.
const excessive=new Array(65535);Object.defineProperty(excessive,0,{get(){throw Error('nome não deve ser lido');}});
await assert.rejects(MakeZip.makeZip(excessive),/excede 65.534 itens/);
// Preserve sequential, case-insensitive disambiguation exactly (incl. collisions).
const mixedNames=['a.txt','A (2).txt','A.txt','a.txt','a (3).txt','a (2).txt','a.txt'];
const dedup=MakeZip._nomes(mixedNames.map(name=>({name,text:''}))).map(x=>x.name);
assert.deepEqual(Array.from(dedup),['a.txt','A (2).txt','A (3).txt','a (4).txt','a (3) (2).txt','a (2) (2).txt','a (5).txt']);
const manyNames=Array.from({length:4000},()=>({name:'mesmo.pdf',text:''})),clock=performance.now();
const renamed=MakeZip._nomes(manyNames);assert.equal(renamed.at(-1).name,'mesmo (4000).pdf');assert.equal(new Set(renamed.map(e=>e.name)).size,4000);
console.log('ZIP integridade: catálogo, identidade local-central, limites, bit 3 e ZIP64 válidos/negativos, membro bom preservado, 4.000 homônimos em',Math.round(performance.now()-clock),'ms.');
const pythonZips=JSON.parse(fs.readFileSync(new URL('./zip-python-fixture.json',import.meta.url),'utf8'));
for(const [name,encoded] of Object.entries(pythonZips)){
 const py=await ReadZip.pdfsDoZip(new Uint8Array(Buffer.from(encoded,'base64')));
 assert.equal(py.arquivos.length,2,name+JSON.stringify(py.problemas));assert.equal(py.problemas.length,0);
 assert.equal(await py.arquivos[0].text(),'%PDF-1.4 exemplo A');assert.equal(await py.arquivos[1].text(),'%PDF-1.4 exemplo B');
}
console.log('ZIP Python zipfile: quatro arquivos deflate, seekable/streaming ± force_zip64, comentários preservados.');
// Fixed local timestamp V51 golden proves output bytes (names, CRCs, ZIP32) unchanged.
const {createHash}=await import('node:crypto');
class FixedDate extends Date{constructor(...args){super(...(args.length?args:[2026,11,28,2,4,6]));}}
const goldenCtx=vm.createContext({TextEncoder,TextDecoder,Uint8Array,Uint32Array,DataView,Blob,CompressionStream,DecompressionStream,Response,Set,console,setTimeout,Date:FixedDate});
vm.runInContext(html.slice(html.indexOf('var Nomes ='),html.indexOf('var ReadZip =')),goldenCtx);
const goldenNames=['a.txt','A (2).txt','A.txt','a.txt','a (3).txt','a (2).txt','a.txt','Árvore.txt'];
const goldenBlob=await goldenCtx.MakeZip.makeZip(goldenNames.map((name,i)=>({name,text:'á😀'+i})));
assert.equal(createHash('sha256').update(Buffer.from(await goldenBlob.arrayBuffer())).digest('hex'),'5a98a1e044240be461c5680e71f24d1f161b2b74a2e25e01e8816fabf6dcb67d');

// CP437/UTF-8 EFS and Info-ZIP Unicode Path with independent raw-name CRC.
const enc=new TextEncoder();
function extraField(id,data){
 const e=new Uint8Array(4+data.length),v=new DataView(e.buffer);v.setUint16(0,id,true);v.setUint16(2,data.length,true);e.set(data,4);return e;
}
function upath(raw,name,{crc=MakeZip._crc32(raw),version=1}={}){
 const u=typeof name==='string'?enc.encode(name):name,data=new Uint8Array(5+u.length),v=new DataView(data.buffer);
 data[0]=version;v.setUint32(1,crc,true);data.set(u,5);return extraField(0x7075,data);
}
function concat(...parts){const out=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));let at=0;for(const p of parts){out.set(p,at);at+=p.length;}return out;}
function nameFixture(raw,{flag=0,centralExtra=new Uint8Array(),localExtra=new Uint8Array()}={}){
 const body=enc.encode('%PDF-1.4 somente fixture'),crc=MakeZip._crc32(body);
 const local=new Uint8Array(30),l=new DataView(local.buffer);l.setUint32(0,0x04034b50,true);l.setUint16(4,20,true);l.setUint16(6,flag,true);l.setUint32(14,crc,true);l.setUint32(18,body.length,true);l.setUint32(22,body.length,true);l.setUint16(26,raw.length,true);l.setUint16(28,localExtra.length,true);
 const cd=new Uint8Array(46),c=new DataView(cd.buffer);c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,flag,true);c.setUint32(16,crc,true);c.setUint32(20,body.length,true);c.setUint32(24,body.length,true);c.setUint16(28,raw.length,true);c.setUint16(30,centralExtra.length,true);
 const end=new Uint8Array(22),e=new DataView(end.buffer);e.setUint32(0,0x06054b50,true);e.setUint16(8,1,true);e.setUint16(10,1,true);e.setUint32(12,cd.length+raw.length+centralExtra.length,true);e.setUint32(16,local.length+raw.length+localExtra.length+body.length,true);
 return concat(local,raw,localExtra,body,cd,raw,centralExtra,end);
}
const rawLegado=concat(enc.encode('Pasta/a'),new Uint8Array([0x82]),enc.encode('.pdf'));
const legacy=await ReadZip.pdfsDoZip(nameFixture(rawLegado));
assert.equal(legacy.arquivos[0].name,'aé.pdf');assert.equal(legacy.arquivos[0].origemZip,'Pasta/aé.pdf');
assert.equal(legacy.problemas.length,0);
const badUtf8=await ReadZip.pdfsDoZip(nameFixture(rawLegado,{flag:0x800}));
assert.equal(badUtf8.arquivos.length,0);assert.match(badUtf8.problemas[0],/nome ZIP declarado UTF-8 inválido/);assert(!badUtf8.problemas[0].includes('�'));
const utfName='Café/資料😀.pdf';const utf=await ReadZip.pdfsDoZip(nameFixture(enc.encode(utfName),{flag:0x800}));assert.equal(utf.arquivos[0].origemZip,utfName);
const literalReplacement=await ReadZip.pdfsDoZip(nameFixture(enc.encode('Literal�.pdf'),{flag:0x800}));assert.equal(literalReplacement.arquivos[0].name,'Literal�.pdf');
const bomName=await ReadZip.pdfsDoZip(nameFixture(enc.encode('\uFEFFa.pdf'),{flag:0x800}));assert.equal(bomName.arquivos.length,0);assert.match(bomName.problemas[0],/BOM inesperado/);
const ctrl=await ReadZip.pdfsDoZip(nameFixture(enc.encode('a\u0000.pdf')));assert.equal(ctrl.arquivos.length,0);assert.match(ctrl.problemas[0],/caracteres de controle/);
const uni='Pasta/Árvore😀.pdf',validExtra=upath(rawLegado,uni);
for(const local of [new Uint8Array(),validExtra]){
 const r=await ReadZip.pdfsDoZip(nameFixture(rawLegado,{centralExtra:validExtra,localExtra:local}));assert.equal(r.arquivos[0].origemZip,uni);assert.equal(r.problemas.length,0);
}
for(const e of [upath(rawLegado,uni,{crc:0}),upath(rawLegado,uni,{version:2})]){
 const r=await ReadZip.pdfsDoZip(nameFixture(rawLegado,{centralExtra:e,localExtra:e}));assert.equal(r.arquivos[0].origemZip,'Pasta/aé.pdf');
}
for(const [bad,pattern] of [
 [nameFixture(rawLegado,{centralExtra:upath(rawLegado,new Uint8Array([0xff]))}),/UTF-8 inválido/],
 [nameFixture(rawLegado,{centralExtra:concat(validExtra,upath(rawLegado,'Pasta/Outro.pdf'))}),/Unicode Path ZIP divergentes/],
 [nameFixture(rawLegado,{centralExtra:validExtra,localExtra:upath(rawLegado,'Pasta/Outro.pdf')}),/Unicode Path local e central/],
 [nameFixture(rawLegado,{centralExtra:upath(rawLegado,'Pasta/Outro.txt')}),/altera tipo ou estrutura/],
 [nameFixture(rawLegado,{centralExtra:upath(rawLegado,'Outro.pdf')}),/altera tipo ou estrutura/],
 [nameFixture(enc.encode('base.pdf'),{flag:0x800,centralExtra:upath(enc.encode('base.pdf'),'outro.pdf')}),/UTF-8 e Unicode Path/],
 [nameFixture(rawLegado,{centralExtra:extraField(8,new Uint8Array([1]))}),/codificação estendida/]
]){
 const r=await ReadZip.pdfsDoZip(bad);assert.equal(r.arquivos.length,0);assert.match(r.problemas[0],pattern);
}
// A local-only valid Unicode Path is not evidence of a central conflict.
// Keep the central label, never promote an alias when the catalog did not declare it.
for(const c of [new Uint8Array(),upath(rawLegado,uni,{crc:0}),upath(rawLegado,uni,{version:2})]){
 const r=await ReadZip.pdfsDoZip(nameFixture(rawLegado,{centralExtra:c,localExtra:validExtra}));
 assert.equal(r.arquivos.length,1);assert.equal(r.arquivos[0].origemZip,'Pasta/aé.pdf');
 assert.equal(await r.arquivos[0].text(),'%PDF-1.4 somente fixture');assert.equal(r.problemas.length,0);
}
for(const l of [new Uint8Array(),upath(rawLegado,'Pasta/Outro.pdf',{crc:0}),upath(rawLegado,'Pasta/Outro.pdf',{version:2})]){
 const r=await ReadZip.pdfsDoZip(nameFixture(rawLegado,{centralExtra:validExtra,localExtra:l}));
 assert.equal(r.arquivos.length,1);assert.equal(r.arquivos[0].origemZip,uni);assert.equal(r.problemas.length,0);
}
for(const [local,pattern] of [
 [upath(rawLegado,'Pasta/Outro.txt'),/altera tipo ou estrutura/],
 [upath(rawLegado,'Outro.pdf'),/altera tipo ou estrutura/],
 [upath(rawLegado,new Uint8Array([0xff])),/UTF-8 inválido/],
 [concat(validExtra,upath(rawLegado,'Pasta/Outro.pdf')),/Unicode Path ZIP divergentes/],
 [concat(validExtra,extraField(8,new Uint8Array([1]))),/codificação estendida/]
]){
 const r=await ReadZip.pdfsDoZip(nameFixture(rawLegado,{localExtra:local}));assert.equal(r.arquivos.length,0);assert.match(r.problemas[0],pattern);
}
// An otherwise unknown extension cannot displace a confirmed UTF-8 alias;
// preserve existing agreement with the central base, but reject ambiguity.
const sameBase=upath(rawLegado,'Pasta/aé.pdf'),extUnknown=extraField(8,new Uint8Array([1]));
for(const [centralExtra,localExtra] of [[sameBase,extUnknown],[new Uint8Array(),concat(sameBase,extUnknown)]]){
 const r=await ReadZip.pdfsDoZip(nameFixture(rawLegado,{centralExtra,localExtra}));
 assert.equal(r.arquivos.length,1);assert.equal(r.arquivos[0].origemZip,'Pasta/aé.pdf');
}
for(const localName of ['base.pdf','outro.pdf']){
 const r=await ReadZip.pdfsDoZip(nameFixture(enc.encode('base.pdf'),{flag:0x800,localExtra:upath(enc.encode('base.pdf'),localName)}));
 assert.equal(r.arquivos.length,localName==='base.pdf'?1:0);
 if(localName!=='base.pdf')assert.match(r.problemas[0],/UTF-8 e Unicode Path/);
}
// Independent three-member fixture: valid local-only, true conflict, plain sibling.
const {localUnicodeZip}=await import('./zip-unicode-local-fixture.cjs').then(r=>r.default);
const mixedUnicode=await ReadZip.pdfsDoZip(Uint8Array.from(localUnicodeZip(Buffer.from('%PDF-1.4 ficticio A é'),Buffer.from('%PDF-1.4 ficticio B 😀'))));
assert.equal(mixedUnicode.totalPDFs,3);assert.equal(mixedUnicode.recusadosPDF,1);assert.equal(mixedUnicode.nomesInvalidos,0);
assert.deepEqual(Array.from(mixedUnicode.arquivos,x=>x.name),['aé.pdf','controle.pdf']);
assert.deepEqual(Buffer.from(await mixedUnicode.arquivos[0].arrayBuffer()),Buffer.from('%PDF-1.4 ficticio A é'));assert.deepEqual(Buffer.from(await mixedUnicode.arquivos[1].arrayBuffer()),Buffer.from('%PDF-1.4 ficticio B 😀'));
assert.match(mixedUnicode.problemas[0],/Unicode Path local e central/);
console.log('Unicode Path local/central: local isolado não rebatiza nem cria conflito; campo ausente/CRC antigo/versão desconhecida, EFS e estrutura validados.');
const cp437All=concat(new Uint8Array(Array.from({length:128},(_,i)=>i+128)),enc.encode('.pdf'));
const cpName=ReadZip.listar(nameFixture(cp437All))[0].nome;
assert.equal(cpName,'ÇüéâäàåçêëèïîìÄÅÉæÆôöòûùÿÖÜ¢£¥₧ƒáíóúñÑªº¿⌐¬½¼¡«»░▒▓│┤╡╢╖╕╣║╗╝╜╛┐└┴┬├─┼╞╟╚╔╩╦╠═╬╧╨╤╥╙╘╒╓╫╪┘┌█▄▌▐▀αßΓπΣσµτΦΘΩδ∞φε∩≡±≥≤⌠⌡÷≈°∙·√ⁿ²■ .pdf');
console.log('ZIP nomes: 128 bytes CP437, UTF8 estrito, U+FFFD literal, Unicode Path v1/CRC e ambiguidades/refusões aprovados.');
// Import provenance counts only known PDF entries; unknown names/catalogs separate.
const {ResumoImportacao}=context;
assert(ResumoImportacao&&!ResumoImportacao.tem(ResumoImportacao.vazio()));
const knownBad=await ReadZip.pdfsDoZip(badName);assert.equal(knownBad.totalPDFs,2);assert.equal(knownBad.recusadosPDF,1);assert.equal(knownBad.pendentesPDF,0);
const knownLimit=await ReadZip.pdfsDoZip(oversized);assert.equal(knownLimit.recusadosPDF,1);assert.equal(knownLimit.arquivos.length,1);
const aggregateLimit=bytes.slice();new DataView(aggregateLimit.buffer).setUint32(central+24,513*1024*1024,true);
const limited=await ReadZip.pdfsDoZip(aggregateLimit);assert.equal(limited.totalPDFs,2);assert.equal(limited.recusadosPDF,1);assert.match(limited.problemas[0],/limite de 512 MB/);
let stop=false;
const cancelledZip=await ReadZip.pdfsDoZip(bytes,()=>{stop=true;},()=>stop);
assert.equal(cancelledZip.totalPDFs,2);assert.equal(cancelledZip.arquivos.length,1);assert.equal(cancelledZip.pendentesPDF,1);assert.equal(cancelledZip.recusadosPDF,0);
assert.equal(badUtf8.totalPDFs,0);assert.equal(badUtf8.nomesInvalidos,1);assert.equal(badUtf8.recusadosPDF,0);assert.equal(badUtf8.pendentesPDF,0);
let totals=ResumoImportacao.vazio();for(const r of [knownBad,knownLimit,limited,cancelledZip,badUtf8])ResumoImportacao.incluir(totals,r);
assert.equal(totals.zipComPendencias,5);assert.equal(totals.pdfRecusados,3);assert.equal(totals.pdfPendentes,1);assert.equal(totals.nomesIndeterminados,1);
const unknown=ResumoImportacao.vazio();unknown.zipSemCatalogo=1;unknown.fontesPendentes=2;
totals=ResumoImportacao.somar(totals,unknown);assert(ResumoImportacao.tem(totals));
const nota=ResumoImportacao.nota(totals);
assert.match(nota,/3 PDF\(s\) identificado\(s\) recusado\(s\)/);
assert.match(nota,/1 PDF\(s\) identificado\(s\) não processado\(s\)/);
assert.match(nota,/1 membro\(s\) com nome\/tipo não confirmável/);
assert.match(nota,/1 ZIP\(s\) sem catálogo confirmado \(quantidade de membros desconhecida\)/);
assert.match(nota,/2 fonte\(s\) escolhida\(s\) não inspecionada\(s\)/);
assert(!/relatorio|aé\.pdf|Pasta\//.test(nota));
assert.equal(ResumoImportacao.vazio().zipSemCatalogo,0);
console.log('Proveniência importação: recusados, limites, cancelados, nomes indeterminados, catálogo desconhecido e fontes não inspecionadas separados sem caminhos.');

// Portable UTF-8 component names, explicit partial/block/collision suffixes and dotted directories.
const longPartial='a'.repeat(180)+'-parcial.txt',longBlock='測'.repeat(176)+'-parcial-bloco-007.md';
const longEmoji='a'.repeat(175)+'😀.txt',longCJK='測'.repeat(176)+'.txt';
const safeNames=[longPartial,longBlock,longEmoji,longCJK,'a'.repeat(174)+'👩‍💻.txt','x\uD800.txt','Literal�.txt','pasta.v1/README','pasta.v1/README','Café.txt','Cafe\u0301.txt',longPartial,longBlock];
const extra=MakeZip._nomes(safeNames.map((name,i)=>({name,text:'Texto 😀 '+i+'\r\n'})));
for(const [i,e] of extra.entries()){
 for(const component of e.name.split('/')){
   assert(component.length<=180,JSON.stringify(e.name));
   assert(Buffer.byteLength(component,'utf8')<=240,JSON.stringify(e.name));
   assert.equal(new TextDecoder('utf-8',{fatal:true}).decode(enc.encode(component)),component);
 }
 assert.equal(e.text,'Texto 😀 '+i+'\r\n');
}
assert.match(extra[0].name,/-parcial\.txt$/);
assert.match(extra[1].name,/-parcial-bloco-007\.md$/);
assert.match(extra[11].name,/-parcial \(2\)\.txt$/);
assert.match(extra[12].name,/-parcial-bloco-007 \(2\)\.md$/);
assert.equal(extra[2].name,'a'.repeat(175)+'.txt');
assert.equal(extra[4].name,'a'.repeat(174)+'.txt');
assert.equal(extra[5].name,'x-.txt');
assert.equal(extra[6].name,'Literal�.txt');
assert.equal(extra[7].name,'pasta.v1/README');
assert.equal(extra[8].name,'pasta.v1/README (2)');
assert.equal(extra[9].name,'Café.txt');
assert.equal(extra[10].name,'Cafe\u0301 (2).txt');
assert.equal(new Set(extra.map(x=>x.name.normalize('NFC').toLowerCase())).size,extra.length);
const extraZip=new Uint8Array(await(await MakeZip.makeZip(safeNames.map((name,i)=>({name,text:'Texto 😀 '+i+'\r\n'})))).arrayBuffer());
const extraList=ReadZip.listar(extraZip);
for(let i=0;i<extraList.length;i++){
 assert.equal(extraList[i].nome,extra[i].name);
 assert.equal(new TextDecoder().decode(await ReadZip.extrair(extraZip,extraList[i])),'Texto 😀 '+i+'\r\n');
}
console.log('Nomes ZIP longos/emoji/CJK, NFC sem reescrever nome, extensão/parcial/bloco/colisão, diretório pontuado, corpos UTF-8 byte a byte aprovados.');

// Admission preserves the exact old duplicate/identity semantics, linearly.
const filaCtx=vm.createContext({});
vm.runInContext(html.slice(html.indexOf('  function chaveDe('),html.indexOf('  var navFila=')),filaCtx);
const antigos=[{name:'igual.pdf',size:10}],a=antigos[0],b={name:'igual.pdf',size:10},c={name:'igual.pdf',size:11};
const novo=[b,c,a,b],esperada=antigos.slice();let rep=0;
for(const f of novo){if(esperada.some(o=>o.name+'|'+o.size===f.name+'|'+f.size))rep++;if(!esperada.includes(f))esperada.push(f);}
const teste=antigos.slice();assert.equal(filaCtx.juntarFilaPDF(teste,novo),rep);assert.deepEqual(teste,esperada);assert.equal(teste.length,3);
const lote=Array.from({length:6000},(_,i)=>({name:'p'+i+'.pdf',size:123})),velha=[],novaFila=[];
let t=performance.now();for(const f of lote){velha.some(o=>o.name+'|'+o.size===f.name+'|'+f.size);if(!velha.includes(f))velha.push(f);}const antes=performance.now()-t;
t=performance.now();assert.equal(filaCtx.juntarFilaPDF(novaFila,lote),0);const depois=performance.now()-t;
assert.deepEqual(novaFila,velha);console.log('Fila PDF admissão 6000 sintéticos: referência '+antes.toFixed(1)+'ms vs Set '+depois.toFixed(1)+'ms; identidade e sequência iguais.');
