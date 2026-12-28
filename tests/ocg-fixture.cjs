// Synthetic PDF optional content. No user document or real hidden content.
const literal='MARCADOR_OCG_SINTETICO_NAO_EXPORTAR';
const normal='Pagina sem uso da camada opcional.';
const invisible='Camada OCR invisivel legitima sem OCG.';
const stream=(s,d='')=>'<< '+d+' /Length '+Buffer.byteLength(s,'latin1')+' >>\nstream\n'+s+'\nendstream';
const tx=(t,y=350,tr='')=>'BT /F1 12 Tf '+tr+' 30 '+y+' Td ('+t+') Tj ET ';
function ocgPDF({base='OFF',catalog=true,inline=false,isolatedResources=false,malformed=false}={}){
 const objs=new Map(),add=(i,v)=>objs.set(i,v);
 const count=inline?11:malformed?12:10;
 add(1,'<< /Type /Catalog /Pages 2 0 R '+(catalog?'/OCProperties << /OCGs [3 0 R] /D << /BaseState /'+base+' /Order [3 0 R] >> >>':'')+' >>');
 add(2,'<< /Type /Pages /Kids ['+Array.from({length:count},(_,i)=>(10+i*2)+' 0 R').join(' ')+'] /Count '+count+' >>');
 add(3,'<< /Type /OCG /Name (Camada sintetica) >>');
 add(4,'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
 add(5,stream(tx(literal),'/Type /XObject /Subtype /Form /BBox [0 0 400 400] /OC 3 0 R'));
 add(6,stream('/OC /L BDC '+tx(literal)+' EMC','/Type /XObject /Subtype /Form /BBox [0 0 400 400] /Resources << /Font << /F1 4 0 R >> /Properties << /L 3 0 R >> >>'));
 add(7,stream('abcdefghijkl','/Type /XObject /Subtype /Image /Width 2 /Height 2 /ColorSpace /DeviceRGB /BitsPerComponent 8 /OC 3 0 R'));
 add(8,stream('abcdefghijkl','/Type /XObject /Subtype /Image /Width 2 /Height 2 /ColorSpace /DeviceRGB /BitsPerComponent 8'));
 add(9,'<< /Type /Annot /Subtype /Text /Rect [10 10 30 30] /OC 3 0 R >>');
 add(40,stream('/Inner Do','/Type /XObject /Subtype /Form /BBox [0 0 400 400] /Resources << /XObject << /Inner 6 0 R >> >>'));
 const res='/Resources << /Font << /F1 4 0 R >> /Properties << /L 3 0 R >> /XObject << /HiddenForm 5 0 R /Nested 40 0 R /HiddenImg 7 0 R /VisibleImg 8 0 R >> >>';
 const draw='/VisibleImg Do';
 const content=[
   tx('Texto visivel antes do grupo.')+'/OC /L BDC '+tx(literal,315)+' EMC q 200 0 0 200 40 40 cm '+draw+' Q',
   tx(normal)+'q 200 0 0 200 40 40 cm '+draw+' Q',
   tx('Pagina com formulario opcional.')+'/HiddenForm Do',
   tx('Pagina com formulario aninhado.')+'/Nested Do',
   tx('Pagina com imagem opcional.')+'q 200 0 0 200 40 40 cm /HiddenImg Do Q',
   tx('Pagina com anotacao opcional.'),
   tx(invisible,350,'3 Tr'),
   '/Span << /ActualText (texto normal) >> BDC '+tx('Este texto contem /OC como literal.')+' EMC',
   '/#4F#43 /L BDC '+tx(literal)+' EMC',
   '/Span << /Type /OCMD /OCGs [3 0 R] /P /AnyOff >> BDC '+tx(literal)+' EMC',
   // Contexto com OCG + inline opaco: não declarar visibilidade segura.
   'BI /W 1 /H 1 /BPC 8 /CS /G ID x EI '+tx(literal),
   '/OC BDC '+tx(literal)+' EMC'
 ];
 for(let i=0;i<count;i++){
   const p=10+i*2,c=p+1;
   const pageRes=isolatedResources&&i===3?'/Resources << /Font << /F1 4 0 R >> /XObject << /Nested 40 0 R >> >>':res;
   add(p,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 400 400] '+pageRes+' /Contents '+c+' 0 R '+(i===5?'/Annots [9 0 R]':'')+' >>');
   add(c,stream(content[i]));
 }
 let s='%PDF-1.5\n',off=new Map();
 for(const [id,obj] of [...objs].sort((a,b)=>a[0]-b[0])){off.set(id,s.length);s+=id+' 0 obj\n'+obj+'\nendobj\n';}
 const max=Math.max(...off.keys()),start=s.length;s+='xref\n0 '+(max+1)+'\n0000000000 65535 f \n';
 for(let n=1;n<=max;n++)s+=off.has(n)?String(off.get(n)).padStart(10,'0')+' 00000 n \n':'0000000000 00000 f \n';
 s+='trailer\n<< /Size '+(max+1)+' /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF\n';
 return Buffer.from(s,'latin1');
}
module.exports={ocgPDF,literal,normal,invisible};
