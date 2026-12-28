// Objetos e revisões totalmente fictícios: somente a revisão atual é autorizada.
const stream=(s,dict='')=>'<< '+dict+' /Length '+Buffer.byteLength(s,'latin1')+' >>\nstream\n'+s+'\nendstream';
const catalog=pages=>'<< /Type /Catalog /Pages '+pages+' 0 R >>';
const pages=kids=>'<< /Type /Pages /Kids ['+kids.join(' ')+'] /Count '+kids.length+' >>';
const page=(parent,content,gen=0)=>'<< /Type /Page /Parent '+parent+' 0 R /MediaBox [0 0 400 400] /Resources << /Font << /F1 5 0 R >> >> /Contents '+content+' '+gen+' R >>';
const font='<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
const current='Pagina atual ficticia autorizada.';
const old='MARCADOR FICTICIO DE REVISAO ANTIGA';
const text=t=>stream('BT /F1 12 Tf 30 350 Td ('+t+') Tj ET');
function build(objs,root=1){
 let s='%PDF-1.4\n',off=new Map();
 for(const [id,val,gen=0] of objs){off.set(id,[s.length,gen]);s+=id+' '+gen+' obj\n'+val+'\nendobj\n';}
 const start=s.length,max=Math.max(...off.keys());
 s+='xref\n0 '+(max+1)+'\n0000000000 65535 f \n';
 for(let n=1;n<=max;n++){
  const e=off.get(n);s+=e?String(e[0]).padStart(10,'0')+' '+String(e[1]).padStart(5,'0')+' n \n':'0000000000 00000 f \n';
 }
 s+='trailer\n<< /Size '+(max+1)+' /Root '+root+' 0 R >>\nstartxref\n'+start+'\n%%EOF\n';
 return {s,start,max};
}
function incremental(mode='newRoot'){
 const base=build([[1,catalog(2)],[2,pages(['3 0 R'])],[3,page(2,4)],[4,text(old)],[5,font]]);
 let {s,start,max}=base;
 const next=[];
 if(mode==='newRoot')next.push([6,catalog(7)],[7,pages(['8 0 R'])],[8,page(7,9)],[9,text(current)]);
 if(mode==='sameRoot')next.push([4,text(current)]);
 if(mode==='freed'||mode==='generation')next.push([4,text(current),1]);
 const offsets=[];
 for(const [id,val,gen=0] of next){offsets.push([id,s.length,gen,'n']);s+=id+' '+gen+' obj\n'+val+'\nendobj\n';max=Math.max(max,id);}
 if(mode==='freed')offsets.splice(0,offsets.length,[4,0,1,'f']);
 const xref=s.length;
 s+='xref\n';
 for(const [id,o,g,type] of offsets)s+=id+' 1\n'+String(o).padStart(10,'0')+' '+String(g).padStart(5,'0')+' '+type+' \n';
 const root=mode==='newRoot'?6:1;
 s+='trailer\n<< /Size '+(max+1)+' '+(mode==='missingRoot'?'':'/Root '+root+' 0 R')+' /Prev '+(mode==='cycle'?xref:start)+' >>\nstartxref\n'+xref+'\n%%EOF\n';
 return Buffer.from(s,'latin1');
}
function orphan(mode='root'){
 const objs=[[1,catalog(2)],[2,pages(['3 0 R'])],[3,page(2,4)],[4,text(old)],[5,font],[6,catalog(7)],[7,pages(['8 0 R'])],[8,page(7,9)],[9,text(current)]];
 if(mode==='empty')objs[6]=[7,pages([])];
 if(mode==='badKid')objs[6]=[7,pages(['99 0 R'])];
 if(mode==='badRoot')return Buffer.from(build(objs,99).s,'latin1');
 return Buffer.from(build(objs,6).s,'latin1');
}
module.exports={incremental,orphan,current,old};

const zlib=require('node:zlib');
function row(t,a,b){const r=Buffer.alloc(7);r[0]=t;r.writeUInt32BE(a,1);r.writeUInt16BE(b,5);return r;}
function objStream(objs){let b='',h='';for(const [id,val] of objs){h+=id+' '+b.length+' ';b+=val+' ';}return stream(zlib.deflateSync(Buffer.from(h+b,'latin1')).toString('latin1'),'/Type /ObjStm /N '+objs.length+' /First '+h.length+' /Filter /FlateDecode');}
function xrefStreamPDF(mode='valid'){
 let s='%PDF-1.7\n',offsets={};
 const add=(id,obj)=>{offsets[id]=s.length;s+=id+' 0 obj\n'+obj+'\nendobj\n';};
 const packed=[[1,catalog(2)],[2,pages(['3 0 R'])],[3,page(2,4)],[5,font]];
 add(4,text(current));add(6,objStream(packed));add(8,text(old)); // objeto fisicamente presente, livre no xref
 const xref=s.length;offsets[7]=xref;
 const rows=[];
 for(let id=0;id<=8;id++){
  const at=packed.findIndex(([n])=>n===id);
  if(id===0)rows.push(row(0,0,65535));
  else if(id===8||id===3&&mode==='freeCompressed')rows.push(row(0,0,1));
  else if(id===3&&mode==='unknownType')rows.push(row(7,6,2));
  else if(at>=0)rows.push(row(2,6,id===3&&mode==='wrongIndex'?1:at));
  else rows.push(row(1,offsets[id],0));
 }
 let bytes=Buffer.concat(rows);if(mode==='truncated')bytes=bytes.subarray(0,bytes.length-1);
 add(7,stream(zlib.deflateSync(bytes).toString('latin1'),'/Type /XRef /Size 9 /Root 1 0 R /W [1 4 2] /Filter /FlateDecode'));
 s+='startxref\n'+xref+'\n%%EOF\n';
 return Buffer.from(s,'latin1');
}
function hybridPDF(){
 const base=build([[1,catalog(2)],[2,pages(['3 0 R'])],[3,page(2,4)],[4,text(old)],[5,font]]);
 let s=base.s,offs={};const add=(id,obj)=>{offs[id]=s.length;s+=id+' 0 obj\n'+obj+'\nendobj\n';};
 add(2,pages(['8 0 R']));add(7,text(current));add(9,objStream([[8,page(2,7)]]));
 add(10,stream(row(2,9,0).toString('latin1'),'/Type /XRef /Size 11 /Index [8 1] /W [1 4 2]'));
 const xref=s.length;s+='xref\n';
 for(const id of [2,7,9,10])s+=id+' 1\n'+String(offs[id]).padStart(10,'0')+' 00000 n \n';
 s+='trailer\n<< /Root 1 0 R /Size 11 /Prev '+base.start+' /XRefStm '+offs[10]+' >>\nstartxref\n'+xref+'\n%%EOF\n';
 return Buffer.from(s,'latin1');
}
function embeddedHeaderPDF(){
 const forged='BT /F1 12 Tf 30 350 Td ('+current+') Tj ET\n% 1 0 obj << /Type /Catalog /Pages 9 0 R >> endobj';
 return Buffer.from(build([[1,catalog(2)],[2,pages(['3 0 R'])],[3,page(2,4)],[4,stream(forged)],[5,font],[9,pages([])]]).s,'latin1');
}
module.exports.xrefStreamPDF=xrefStreamPDF;module.exports.hybridPDF=hybridPDF;module.exports.embeddedHeaderPDF=embeddedHeaderPDF;
function incrementalStreamPDF(){
 const b=build([[1,catalog(2)],[2,pages(['3 0 R'])],[3,page(2,4)],[4,text(old)],[5,font]]);
 let s=b.s,offs={};const add=(id,obj)=>{offs[id]=s.length;s+=id+' 0 obj\n'+obj+'\nendobj\n';};
 add(6,catalog(7));add(7,pages(['8 0 R']));add(8,page(7,9));add(9,text(current));
 const xref=s.length;offs[10]=xref;
 const data=Buffer.concat([6,7,8,9,10].map(id=>row(1,offs[id],0)));
 add(10,stream(zlib.deflateSync(data).toString('latin1'),'/Type /XRef /Size 11 /Root 6 0 R /Prev '+b.start+' /Index [6 5] /W [1 4 2] /Filter /FlateDecode'));
 s+='startxref\n'+xref+'\n%%EOF\n';return Buffer.from(s,'latin1');
}
function ambiguousPDF(mode){
 let s=orphan().toString('latin1'),p=Number(s.match(/startxref\n(\d+)/)[1]);
 if(mode==='fakeEOF')s+='startxref\n'+p+'\n%%EOF\n';
 if(mode==='duplicateRoot')s=s.replace('/Root 6 0 R','/Root 6 0 R /Root 1 0 R');
 if(mode==='badOffset')s=s.replace('startxref\n'+p,'startxref\n0');
 if(mode==='badParent')s=s.replace('/Parent 7 0 R','/Parent 2 0 R');
 return Buffer.from(s,'latin1');
}
function overlapPDF(){
 let s='%PDF-1.4\n',off={};const add=(id,val)=>{off[id]=s.length;s+=id+' 0 obj\n'+val+'\nendobj\n';};
 add(1,catalog(2));add(2,pages(['3 0 R']));add(3,page(2,4));
 add(4,stream('BT /F1 12 Tf 30 350 Td ('+current+') Tj ET\n8 0 obj\n'+catalog(2)+'\nendobj'));
 off[8]=s.indexOf('8 0 obj');add(5,font);
 const x=s.length;s+='xref\n0 9\n0000000000 65535 f \n';
 for(let n=1;n<=8;n++)s+=off[n]!==undefined?String(off[n]).padStart(10,'0')+' 00000 n \n':'0000000000 00000 f \n';
 s+='trailer\n<< /Root 8 0 R /Size 9 >>\nstartxref\n'+x+'\n%%EOF\n';
 return Buffer.from(s,'latin1');
}
module.exports.incrementalStreamPDF=incrementalStreamPDF;module.exports.ambiguousPDF=ambiguousPDF;module.exports.overlapPDF=overlapPDF;

// Estrutura de xref linearizado (dois trailers; forward Prev documentado no Anexo F).
// Fixture de parser, sem prometer renderização/otimização linearizada integral.
function linearIndexPDF(){
 let s='%PDF-1.4\n',o={};const add=(id,v)=>{o[id]=s.length;s+=id+' 0 obj\n'+v+'\nendobj\n';};
 add(4,'<< /Linearized 1 /L LLLLLLLLLL /H [0 0] /O 7 /E EEEEEEEEEE /N 1 /T TTTTTTTTTT >>');
 const first=s.length;s+='xref\n4 6\n';
 for(let id=4;id<=9;id++)s+=('Q'+id).padEnd(10,'Q')+' 00000 n \n';
 s+='trailer\n<< /Size 10 /Root 5 0 R /Prev PPPPPPPPPP >>\nstartxref\n0\n%%EOF\n';
 add(5,catalog(6));add(6,pages(['7 0 R']));
 add(7,'<< /Type /Page /Parent 6 0 R /MediaBox [0 0 400 400] /Resources << /Font << /F1 9 0 R >> >> /Contents 8 0 R >>');
 add(8,text(current));add(9,font);const endFirst=s.length;
 add(1,'<< /Producer (Teste) >>');add(2,'<< /Creator (Teste) >>');add(3,'(Teste)');
 const main=s.length;s+='xref\n0 4\n0000000000 65535 f \n';
 for(let id=1;id<=3;id++)s+=String(o[id]).padStart(10,'0')+' 00000 n \n';
 s+='trailer\n<< /Size 10 >>\nstartxref\n'+first+'\n%%EOF\n';
 const pad=n=>String(n).padStart(10,'0');
 s=s.replace('LLLLLLLLLL',pad(s.length)).replace('EEEEEEEEEE',pad(endFirst)).replace('TTTTTTTTTT',pad(main)).replace('PPPPPPPPPP',pad(main));
 for(let id=4;id<=9;id++)s=s.replace(('Q'+id).padEnd(10,'Q'),pad(o[id]));
 return Buffer.from(s,'latin1');
}
module.exports.linearIndexPDF=linearIndexPDF;

// Lotes moderados inteiramente fictícios: exercitam responsividade sem PDFs reais.
function manyObjectsPDF(count=8000){
 const objs=[[1,catalog(2)],[2,pages(['3 0 R'])],[3,page(2,4)],[4,text(current)],[5,font]];
 for(let i=0;i<count;i++)objs.push([i+6,'<< /Dummy '+i+' >>']);
 return Buffer.from(build(objs).s,'latin1');
}
function manyCompressedPDF(count=3000){
 let s='%PDF-1.7\n',offs={};const add=(id,obj)=>{offs[id]=s.length;s+=id+' 0 obj\n'+obj+'\nendobj\n';};
 const packed=[[1,catalog(2)],[2,pages(['3 0 R'])],[3,page(2,4)],[5,font]];
 for(let i=0;i<count;i++)packed.push([10+i,'<< /Dummy '+i+' >>']);
 add(4,text(current));add(6,objStream(packed));
 const xref=s.length;offs[7]=xref;
 const map=new Map(packed.map(([id],i)=>[id,i])),size=count+10,rows=[];
 for(let id=0;id<size;id++){
  if(map.has(id))rows.push(row(2,6,map.get(id)));
  else if(offs[id]!==undefined)rows.push(row(1,offs[id],0));
  else rows.push(row(0,0,id===0?65535:0));
 }
 add(7,stream(zlib.deflateSync(Buffer.concat(rows)).toString('latin1'),'/Type /XRef /Size '+size+' /Root 1 0 R /W [1 4 2] /Filter /FlateDecode'));
 s+='startxref\n'+xref+'\n%%EOF\n';return Buffer.from(s,'latin1');
}
function manyPagesPDF(count=700){
 const kids=Array.from({length:count},(_,i)=>(i+6)+' 0 R');
 const objs=[[1,catalog(2)],[2,pages(kids)],[4,text(current)],[5,font]];
 for(let i=0;i<count;i++)objs.push([i+6,page(2,4)]);
 return Buffer.from(build(objs).s,'latin1');
}
function paddedPDF(){
 const objs=[[1,catalog(2)],[2,pages(['3 0 R'])],[3,page(2,4)],[4,text(current)],[5,font],[6,stream(' '.repeat(2*1024*1024+1024))]];
 return Buffer.from(build(objs).s,'latin1');
}
module.exports.manyObjectsPDF=manyObjectsPDF;module.exports.manyCompressedPDF=manyCompressedPDF;module.exports.manyPagesPDF=manyPagesPDF;module.exports.paddedPDF=paddedPDF;

// Documento de busca com linhas curtas, fisicamente dentro das páginas.
function searchResultPDF(){
 const count=24,firstPage=6,firstContent=firstPage+count;
 const kids=Array.from({length:count},(_,i)=>(firstPage+i)+' 0 R');
 const objs=[[1,catalog(2)],[2,pages(kids)],[5,font]];
 for(let i=0;i<count;i++){
  objs.push([firstPage+i,page(2,firstContent+i)]);
  const lines=i===count-1?['Café exclusivo e CAFÉ exclusivo <img> fim.']:Array.from({length:8},()=> 'Trecho repetido para busca.');
  const content='BT /F1 12 Tf 30 350 Td '+lines.map((t,j)=>(j?'0 -18 Td ':'')+'('+t+') Tj').join(' ')+' ET';
  objs.push([firstContent+i,stream(content)]);
 }
 return Buffer.from(build(objs).s,'latin1');
}
module.exports.searchResultPDF=searchResultPDF;
