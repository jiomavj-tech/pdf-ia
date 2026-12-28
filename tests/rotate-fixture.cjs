// Synthetic geometry: same visual content with page rotation and inverse text
// matrix. Stream order deliberately differs from reading order.
function rotationPDF(giro=0,opts={}){
 const {parentRotate=giro,childRotate,inherited=true,crop=false,form=false,ambiguous=false,mixed=false,vertical=false,invalidBox=false}=opts;
 const deg=((giro%360)+360)%360;
 const media=[10,20,410,420],box=crop?[30,40,390,400]:media;
 const [x,y,X,Y]=box,w=X-x,h=Y-y;
 function inverse(u,v){
  return deg===90?[0,1,-1,0,x+w-v,y+u]:deg===180?[-1,0,0,-1,x+w-u,y+h-v]:deg===270?[0,-1,1,0,x+v,y+h-u]:[1,0,0,1,x+u,y+v];
 }
 function matrix(u,v,uncertain){
  return form?[1,0,0,1,u,v]:ambiguous||uncertain?[1,0,0,1,x+u,y+v]:inverse(u,v);
 }
 const tx=(u,v,t,uncertain=false)=>'BT /F1 12 Tf '+matrix(u,v,uncertain).join(' ')+' Tm '+(vertical?'<'+t+'>':'('+t+')')+' Tj ET ';
 const content=vertical?tx(40,300,'0042')+tx(70,350,'0041'):
  tx(40,300,'SEGUNDA LINHA')+tx(70,350,'BETA',mixed)+tx(40,350,'ALFA');
 const stream=(s,d='')=>'<< '+d+' /Length '+Buffer.byteLength(s,'latin1')+' >>\nstream\n'+s+'\nendstream';
 const objects=new Map(),add=(id,v)=>objects.set(id,v);
 add(1,'<< /Type /Catalog /Pages 2 0 R >>');
 add(2,'<< /Type /Pages /Kids [3 0 R] /Count 1 /MediaBox ['+media.join(' ')+'] '+(inherited?'/Rotate '+parentRotate:'')+(crop?' /CropBox ['+box.join(' ')+']':'')+' >>');
 const prop=childRotate!==undefined?'/Rotate '+childRotate:inherited?'':'/Rotate '+giro;
 const cropOverride=invalidBox?' /CropBox [0 0 0 0]':'';
 add(3,'<< /Type /Page /Parent 2 0 R '+prop+cropOverride+' /Resources << /Font << /F1 5 0 R >> '+(form?'/XObject << /Fm 8 0 R >>':'')+' >> /Contents 4 0 R >>');
 add(4,stream(form?'/Fm Do':content));
 if(form)add(8,stream(content,'/Type /XObject /Subtype /Form /BBox [0 0 400 400] /Matrix ['+inverse(0,0).join(' ')+']'));
 if(vertical){
  add(5,'<< /Type /Font /Subtype /Type0 /BaseFont /Synthetic /Encoding /Identity-V /DescendantFonts [6 0 R] /ToUnicode 7 0 R >>');
  add(6,'<< /Type /Font /Subtype /CIDFontType2 /BaseFont /Synthetic /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /DW 1000 >>');
  add(7,stream('1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n2 beginbfchar\n<0041> <0041>\n<0042> <0042>\nendbfchar'));
 }else{
  // CropBox fixture now declares the metrics required for confirmed geometry.
  add(5,'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding '+(crop?'/FirstChar 32 /LastChar 90 /Widths ['+Array(59).fill(500).join(' ')+'] /FontDescriptor 9 0 R':'')+' >>');
  if(crop)add(9,'<< /Type /FontDescriptor /FontName /Helvetica /Flags 32 /FontBBox [-100 -200 700 700] /Ascent 700 /Descent -200 /CapHeight 700 /StemV 80 /ItalicAngle 0 >>');
 }
 let s='%PDF-1.4\n',off=new Map();
 for(const [i,obj] of [...objects].sort((a,b)=>a[0]-b[0])){off.set(i,s.length);s+=i+' 0 obj\n'+obj+'\nendobj\n';}
 const start=s.length,max=Math.max(...off.keys());s+='xref\n0 '+(max+1)+'\n0000000000 65535 f \n';
 for(let i=1;i<=max;i++)s+=off.has(i)?String(off.get(i)).padStart(10,'0')+' 00000 n \n':'0000000000 00000 f \n';
 s+='trailer\n<< /Size '+(max+1)+' /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF\n';return Buffer.from(s,'latin1');
}
module.exports={rotationPDF};
