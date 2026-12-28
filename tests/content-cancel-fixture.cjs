// Synthetic PDF with long but modest uncompressed graphics instruction stream.
const st=s=>'<< /Length '+Buffer.byteLength(s,'latin1')+' >>\nstream\n'+s+'\nendstream';
const tx=(s,y=220)=>'BT /F1 12 Tf 1 0 0 1 30 '+y+' Tm ('+s+') Tj ET\n';
const page='/Type /Page /Parent 2 0 R /MediaBox [0 0 300 300] /Resources << /Font << /F1 5 0 R >> >>';
function contentCancelPDF({first=true,crop=false,ocContext=false,count=600000}={}){
 const long=tx('INICIO DA PAGINA INTERROMPIVEL')+'q Q\n'.repeat(count)+tx('FINAL DA PAGINA INTERROMPIVEL',100);
 const objs=['<< /Type /Catalog /Pages 2 0 R '+(ocContext?'/OCProperties << /OCGs [] >>':'')+' >>','<< /Type /Pages /Kids [3 0 R '+(first?'6 0 R':'')+'] /Count '+(first?2:1)+' >>',
  '<< '+page+(!first&&crop?' /CropBox [10 10 290 290]':'')+' /Contents 4 0 R >>',
  st(first?tx('PRIMEIRA PAGINA COMPLETA'):long),
  crop?'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding /FirstChar 32 /LastChar 127 /Widths ['+Array(96).fill(500).join(' ')+'] /FontDescriptor 8 0 R >>':'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'
 ];
 if(first){objs.push('<< '+page+(crop?' /CropBox [10 10 290 290]':'')+' /Contents 7 0 R >>');objs.push(st(long));}
 if(crop){if(!first){objs.push('null','null');}objs.push('<< /Type /FontDescriptor /FontName /Helvetica /Flags 32 /FontBBox [-166 -225 1000 931] /Ascent 718 /Descent -207 /CapHeight 718 /ItalicAngle 0 /StemV 88 >>');}
 let pdf='%PDF-1.4\n',off=[0];for(const [i,o] of objs.entries()){off.push(pdf.length);pdf+=(i+1)+' 0 obj\n'+o+'\nendobj\n';}
 const x=pdf.length;pdf+='xref\n0 '+off.length+'\n0000000000 65535 f \n'+off.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+off.length+' /Root 1 0 R >>\nstartxref\n'+x+'\n%%EOF\n';
 return Buffer.from(pdf,'latin1');
}
module.exports={contentCancelPDF};
