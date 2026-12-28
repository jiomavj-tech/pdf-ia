// PDFs fictícios com texto e Form XObjects, sem arquivos de terceiros.
const stream=(dict,s)=>'<< '+dict+' /Length '+Buffer.byteLength(s,'latin1')+' >>\nstream\n'+s+'\nendstream';
function pdf(objs){
 let s='%PDF-1.4\n',offsets=[0];
 objs.forEach((o,i)=>{offsets.push(s.length);s+=(i+1)+' 0 obj\n'+o+'\nendobj\n';});
 const xref=s.length;
 s+='xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';
 return Buffer.from(s,'latin1');
}
const page='<< /Type /Page /Parent 2 0 R /MediaBox [0 0 640 800] /Resources << /Font << /F1 5 0 R >> /XObject << /Fm 6 0 R /Unused 10 0 R /Img 11 0 R /Inherit 12 0 R >> >> /Contents 4 0 R >>';
function formsPDF(){
 return pdf([
  '<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>',page,
  stream('', 'BT /F1 12 Tf 50 750 Td (Cabecalho A) Tj ET\nq 1 0 0 1 40 500 cm /Fm Do Q\nq 1 0 0 1 200 250 cm /Fm Do Q\nq 1 0 0 1 40 150 cm /Inherit Do Q\n/Img Do\nBT /F1 12 Tf 50 100 Td (Rodape A) Tj ET'),
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
  stream('/Type /XObject /Subtype /Form /FormType 1 /BBox [-100 -100 300 200] /Matrix [2 0 0 2 10 20] /Resources << /Font << /F1 7 0 R >> /XObject << /Nested 8 0 R >> >>','BT /F1 12 Tf 5 10 Td (Texto do formulario A) Tj ET\nq 1 0 0 1 10 0 cm /Nested Do Q'),
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding << /Type /Encoding /BaseEncoding /WinAnsiEncoding /Differences [65 /B] >> >>',
  stream('/Type /XObject /Subtype /Form /FormType 1 /BBox [-100 -100 300 200] /Matrix [1 0 0 1 15 -30] /Resources << /Font << /F1 9 0 R >> >>','BT /F1 10 Tf 2 5 Td (Texto interno A) Tj ET'),
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding << /Type /Encoding /BaseEncoding /WinAnsiEncoding /Differences [65 /C] >> >>',
  stream('/Type /XObject /Subtype /Form /BBox [0 0 300 200] /Resources << /Font << /F1 5 0 R >> >>','BT /F1 12 Tf 5 10 Td (FORMULARIO NAO INVOCADO) Tj ET'),
  stream('/Type /XObject /Subtype /Image /Width 10 /Height 10 /ColorSpace /DeviceGray /BitsPerComponent 8','BT /F1 12 Tf 5 10 Td (IMAGEM NAO E TEXTO) Tj ET'),
  stream('/Type /XObject /Subtype /Form /BBox [0 0 300 200]','BT /F1 12 Tf 5 10 Td (Recurso herdado A) Tj ET')
 ]);
}
function cyclePDF(){
 return pdf([
  '<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
  '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 640 800] /Resources << /Font << /F1 5 0 R >> /XObject << /Self 6 0 R /Broken 7 0 R >> >> /Contents 4 0 R >>',
  stream('','BT /F1 12 Tf 50 750 Td (Inicio da pagina) Tj ET /Self Do /Broken Do /Ausente Do BT /F1 12 Tf 50 100 Td (Fim da pagina) Tj ET'),
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
  stream('/Type /XObject /Subtype /Form /BBox [0 0 640 800] /Resources << /Font << /F1 5 0 R >> /XObject << /Self 6 0 R >> >>','BT /F1 12 Tf 40 500 Td (Antes do ciclo) Tj ET /Self Do BT /F1 12 Tf 40 400 Td (Depois do ciclo) Tj ET'),
  stream('/Type /XObject /Subtype /Form /BBox [0 0 640 800] /Filter /FlateDecode','not-a-deflate-block')
 ]);
}
function depthPDF(){
 const objs=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
  '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 640 800] /Resources << /Font << /F1 5 0 R >> /XObject << /Next 6 0 R >> >> /Contents 4 0 R >>',
  stream('','BT /F1 12 Tf 40 750 Td (Inicio da cadeia) Tj ET /Next Do BT /F1 12 Tf 40 80 Td (Fim da cadeia) Tj ET'),
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'];
 for(let i=0;i<15;i++){
   const next=i<14?' /XObject << /Next '+(7+i)+' 0 R >>':'';
   objs.push(stream('/Type /XObject /Subtype /Form /BBox [0 0 640 800] /Resources << /Font << /F1 5 0 R >>'+next+' >>','BT /F1 12 Tf 40 '+(700-i*30)+' Td (Nivel '+(i+1)+') Tj ET '+(i<14?'/Next Do':'')));
 }
 return pdf(objs);
}
function scopePDF(){
 return pdf([
  '<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
  '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 640 800] /Resources << /Font << /F1 5 0 R /F2 6 0 R >> /XObject << /Fm 7 0 R /Rot 8 0 R /BadMatrix 9 0 R >> >> /Contents 4 0 R >>',
  stream('','BT /F1 12 Tf 40 750 Td (Pagina A) Tj ET q BT /F2 12 Tf 40 700 Td (Texto A) Tj ET Q BT 40 650 Td (Restaurado A) Tj ET /Fm Do q 1 0 0 1 30 40 cm /Rot Do Q /BadMatrix Do BT 40 100 Td (Final A) Tj ET'),
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding << /Type /Encoding /BaseEncoding /WinAnsiEncoding /Differences [65 /B] >> >>',
  stream('/Type /XObject /Subtype /Form /BBox [0 0 640 800] /Resources << >>','BT /F1 12 Tf 40 500 Td (Texto sem fonte local) Tj ET'),
  stream('/Type /XObject /Subtype /Form /BBox [0 0 640 800] /Matrix [0 1 -1 0 100 200] /Resources << /Font << /F1 5 0 R >> >>','BT /F1 12 Tf 10 20 Td (Rotado) Tj ET'),
  stream('/Type /XObject /Subtype /Form /BBox [0 0 640 800] /Matrix [1 0] /Resources << /Font << /F1 5 0 R >> >>','BT /F1 12 Tf 100 400 Td (Matriz invalida) Tj ET')
 ]);
}
function budgetPDF(kind){
 const carga=kind==='bytes'?'%'+'x'.repeat(1024*1024-2)+'\n':'q Q';
 const vezes=kind==='bytes'?33:2049;
 return pdf([
  '<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
  '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 640 800] /Resources << /Font << /F1 5 0 R >> /XObject << /Fm 6 0 R >> >> /Contents 4 0 R >>',
  stream('','BT /F1 12 Tf 40 750 Td (Antes do limite) Tj ET '+('/Fm Do\n'.repeat(vezes))+'BT /F1 12 Tf 40 80 Td (Depois do limite) Tj ET'),
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
  stream('/Type /XObject /Subtype /Form /BBox [0 0 640 800]',carga)
 ]);
}
module.exports={formsPDF,cyclePDF,depthPDF,scopePDF,budgetPDF};
