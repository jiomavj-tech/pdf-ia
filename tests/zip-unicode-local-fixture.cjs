// Synthetic ZIP32 stored members; independent CRC implementation, no private files.
const crc32=b=>{let c=0xffffffff;for(const x of b){c^=x;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);}return(c^0xffffffff)>>>0;};
function pathExtra(raw,name){
 const u=Buffer.from(name,'utf8'),e=Buffer.alloc(9+u.length);
 e.writeUInt16LE(0x7075,0);e.writeUInt16LE(5+u.length,2);e[4]=1;e.writeUInt32LE(crc32(raw),5);u.copy(e,9);return e;
}
function localUnicodeZip(first,second){
 const a=Buffer.concat([Buffer.from('Pasta/a'),Buffer.from([0x82]),Buffer.from('.pdf')]);
 const b=Buffer.from('Pasta/conflito.pdf'),c=Buffer.from('Pasta/controle.pdf');
 const empty=Buffer.alloc(0),rows=[
  {raw:a,local:pathExtra(a,'Pasta/Árvore😀.pdf'),central:empty,body:Buffer.from(first)},
  {raw:b,local:pathExtra(b,'Pasta/divergente.pdf'),central:pathExtra(b,'Pasta/confirmado.pdf'),body:Buffer.from(first)},
  {raw:c,local:empty,central:empty,body:Buffer.from(second)}
 ];
 const locals=[],centrals=[];let off=0;
 for(const r of rows){
  const l=Buffer.alloc(30),cd=Buffer.alloc(46),crc=crc32(r.body);
  l.writeUInt32LE(0x04034b50);l.writeUInt16LE(20,4);l.writeUInt32LE(crc,14);l.writeUInt32LE(r.body.length,18);l.writeUInt32LE(r.body.length,22);l.writeUInt16LE(r.raw.length,26);l.writeUInt16LE(r.local.length,28);
  cd.writeUInt32LE(0x02014b50);cd.writeUInt16LE(20,4);cd.writeUInt16LE(20,6);cd.writeUInt32LE(crc,16);cd.writeUInt32LE(r.body.length,20);cd.writeUInt32LE(r.body.length,24);cd.writeUInt16LE(r.raw.length,28);cd.writeUInt16LE(r.central.length,30);cd.writeUInt32LE(off,42);
  const block=Buffer.concat([l,r.raw,r.local,r.body]);locals.push(block);centrals.push(Buffer.concat([cd,r.raw,r.central]));off+=block.length;
 }
 const central=Buffer.concat(centrals),e=Buffer.alloc(22);e.writeUInt32LE(0x06054b50);e.writeUInt16LE(rows.length,8);e.writeUInt16LE(rows.length,10);e.writeUInt32LE(central.length,12);e.writeUInt32LE(off,16);
 return Buffer.concat([...locals,central,e]);
}
module.exports={localUnicodeZip};
