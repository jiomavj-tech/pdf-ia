// Artificial Form XObject clipping fixtures. All content is invented.
const marker='MARCADOR FICTICIO FORA DA CAIXA';
const visible='TEXTO VISIVEL';
const st=(d,t)=>'<< '+d+' /Length '+Buffer.byteLength(t,'latin1')+' >>\nstream\n'+t+'\nendstream';
const tx=(t,x,y,tr='')=>'BT /F1 12 Tf '+tr+' 1 0 0 1 '+x+' '+y+' Tm ('+t+') Tj ET ';
function formBBoxPDF(mode='outside'){
 const noMetrics=mode.startsWith('base14'),two=mode==='twoPages';
 const res='/Resources << /Font << /F1 5 0 R >> /XObject << /Fm 6 0 R /Child 8 0 R /Im 9 0 R >> >>';
 const clippedOverhang=mode==='overhang'||mode==='base14Overhang';
 const box=clippedOverhang?'[0 1 50 50]':'[0 0 50 50]';
 const inside=['inside','base14Inside','rotateInside','nestedInside','invisible'].includes(mode);
 let body=tx(marker,100,200);
 if(inside)body=tx('A',5,20,mode==='invisible'?'3 Tr':'');
 if(clippedOverhang||mode==='overhangFull')body=tx('-',5,0);
 if(mode==='blank')body='';
 if(mode==='crossing')body=tx('AAAA',45,20);
 if(mode==='stroke')body=tx(marker,100,200,'1 Tr');
 if(mode==='malformed')body='BT /F1 12 Tf 1 0 0 1 100.5.5 200 Tm ('+marker+') Tj ET';
 if(mode==='afterAdvance')body='BT /F1 12 Tf 1 0 0 1 5 20 Tm (A) Tj 1 0 0 1 100 200 Tm (A) Tj ET';
 if(mode.startsWith('nested'))body='q 1 0 0 1 '+(inside?'0 0':'100 100')+' cm /Child Do Q';
 const pageBody=tx(visible,50,220)+(mode==='unused'?'':'q 1 0 0 1 20 20 cm /Fm Do Q')+(mode==='hiddenImage'?' q 30 0 0 30 5 5 cm /Im Do Q':'');
 const objs=[
  '<< /Type /Catalog /Pages 2 0 R >>',
  '<< /Type /Pages /Kids [3 0 R '+(two?'10 0 R':'')+'] /Count '+(two?2:1)+' >>',
  '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 300] '+res+' /Contents 4 0 R >>',
  st('',pageBody),
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding '+(noMetrics?'':'/FirstChar 32 /LastChar 127 /Widths ['+Array(96).fill(500).join(' ')+'] /FontDescriptor 7 0 R')+' >>',
  st('/Type /XObject /Subtype /Form /BBox '+box+' '+(mode.startsWith('rotate')?'/Matrix [0 1 -1 0 200 10] ':'')+res,body),
  '<< /Type /FontDescriptor /FontName /Helvetica /Flags 32 /FontBBox [-166 -225 1000 931] /Ascent 718 /Descent -207 /CapHeight 718 /ItalicAngle 0 /StemV 88 >>',
  st('/Type /XObject /Subtype /Form /BBox [0 0 200 200] /Matrix [0 1 -1 0 35 0] '+res,tx(inside?'A':marker,10,20)),
  st('/Type /XObject /Subtype /Image /Width 2 /Height 2 /ColorSpace /DeviceGray /BitsPerComponent 8','abcd')
 ];
 if(two){objs.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 300] '+res+' /Contents 11 0 R >>');objs.push(st('',tx(visible,50,220)));}
 let out='%PDF-1.4\n',off=[0];objs.forEach((o,i)=>{off.push(out.length);out+=(i+1)+' 0 obj\n'+o+'\nendobj\n';});
 const xref=out.length;out+='xref\n0 '+off.length+'\n0000000000 65535 f \n'+off.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+off.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';
 return Buffer.from(out,'latin1');
}
module.exports={formBBoxPDF,marker,visible};
