// Synthetic CropBox examples, all content is fictitious.
const marker='MARCADOR_FORA_DO_RECORTE_SINTETICO';
const inside='TEXTO INTERNO CONFIRMADO';
const ocr='OCR INVISIVEL LEGITIMO';
const stream=(s,d='')=>'<< '+d+' /Length '+Buffer.byteLength(s,'latin1')+' >>\nstream\n'+s+'\nendstream';
const tx=(t,x=80,y=250,tr='')=>'BT /F1 12 Tf '+tr+' 1 0 0 1 '+x+' '+y+' Tm ('+t+') Tj ET ';
function cropPDF(mode='inside'){
 const objs=new Map(),add=(id,v)=>objs.set(id,v);
 const two=mode==='twoPages',cid=mode.startsWith('cid');
 const crop=mode==='none'?'':mode==='equal'?'/CropBox [0 0 400 400]':mode==='larger'?'/CropBox [-20 -20 420 420]':mode==='invalid'?'/CropBox [0 0 0 0]':'/CropBox [50 50 350 350]';
 add(1,'<< /Type /Catalog /Pages 2 0 R >>');
 add(2,'<< /Type /Pages /Kids [3 0 R '+(two?'12 0 R':'')+'] /Count '+(two?2:1)+' /MediaBox [0 0 400 400] '+crop+' >>');
 const res='/Resources << /Font << /F1 5 0 R >> /XObject << /Fm 8 0 R /Im 9 0 R >> >>';
 add(3,'<< /Type /Page /Parent 2 0 R '+res+' /Contents 4 0 R >>');
 if(cid){
   add(5,'<< /Type /Font /Subtype /Type0 /BaseFont /SyntheticCID /Encoding /Identity-'+(mode==='cidVertical'?'V':'H')+' /DescendantFonts [6 0 R] /ToUnicode 7 0 R >>');
   add(6,'<< /Type /Font /Subtype /CIDFontType2 /BaseFont /SyntheticCID /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /DW 500 /W '+(mode==='cidWidthsBad'?'[65 [500] 65 [700]]':'[65 [500 500]]')+' /FontDescriptor 10 0 R >>');
   add(7,stream('1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n2 beginbfchar\n<0041> <0041>\n<0042> <0042>\nendbfchar'));
   add(10,'<< /Type /FontDescriptor /FontName /SyntheticCID /Flags 32 /FontBBox [-100 -200 1000 800] /Ascent 800 /Descent -200 /CapHeight 700 /ItalicAngle 0 /StemV 80 >>');
 }else{
   const metrics=mode==='missingWidths'?'':'/FirstChar 32 /LastChar 127 /Widths ['+Array(96).fill(500).join(' ')+']';
   const desc=mode==='missingBBox'?'':'/FontDescriptor 6 0 R';
   add(5,'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding '+metrics+' '+desc+' >>');
   add(6,'<< /Type /FontDescriptor /FontName /Helvetica /Flags 32 /FontBBox [-100 -200 1000 800] /Ascent 800 /Descent -200 /CapHeight 700 /ItalicAngle 0 /StemV 80 >>');
 }
 add(8,stream(tx(mode==='formOutside'?marker:inside,mode==='formOutside'?10:80,mode==='formOutside'?20:250),'/Type /XObject /Subtype /Form /BBox [0 0 400 400]'));
 add(9,stream('abcdefghijkl','/Type /XObject /Subtype /Image /Width 2 /Height 2 /ColorSpace /DeviceRGB /BitsPerComponent 8'));
 let body=tx(inside);
 if(['outside','twoPages'].includes(mode))body+=tx(marker,80,20);
 else if(mode==='crossing')body+=tx(marker,340,250);
 else if(mode==='nearEdge')body+=tx(marker,55,51);
 else if(['none','equal','larger'].includes(mode))body+=tx(marker,80,20);
 else if(mode==='invisible')body=tx(ocr,80,250,'3 Tr');
 else if(mode==='stroke')body=tx(marker,80,250,'1 Tr');
 else if(mode==='malformed')body='BT /F1 12 Tf 1 0 0 1 80 Tm ('+marker+') Tj ET';
 else if(mode==='badNumber')body='BT /F1 12 Tf 1 0 0 1 80.2.3 250 Tm ('+marker+') Tj ET';
 else if(mode==='badHex')body='BT /F1 12 Tf 1 0 0 1 80 250 Tm <4142ZZ> Tj ET';
 else if(mode==='formInside'||mode==='formOutside')body='/Fm Do';
 else if(mode==='imageOnly')body='q 200 0 0 200 60 60 cm /Im Do Q';
 else if(cid)body='BT /F1 12 Tf 3 Tr 1 0 0 1 80 '+(mode==='cidOutside'?20:250)+' Tm <00410042> Tj ET';
 add(4,mode==='brokenStream'?stream('bad flate','/Filter /FlateDecode'):stream(body));
 if(two){add(12,'<< /Type /Page /Parent 2 0 R '+res+' /Contents 13 0 R >>');add(13,stream(tx(inside)));}
 let s='%PDF-1.4\n',off=new Map();for(const [id,obj] of [...objs].sort((a,b)=>a[0]-b[0])){off.set(id,s.length);s+=id+' 0 obj\n'+obj+'\nendobj\n';}
 const start=s.length,max=Math.max(...off.keys());s+='xref\n0 '+(max+1)+'\n0000000000 65535 f \n';
 for(let i=1;i<=max;i++)s+=off.has(i)?String(off.get(i)).padStart(10,'0')+' 00000 n \n':'0000000000 00000 f \n';
 s+='trailer\n<< /Size '+(max+1)+' /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF\n';return Buffer.from(s,'latin1');
}
module.exports={cropPDF,marker,inside,ocr};
