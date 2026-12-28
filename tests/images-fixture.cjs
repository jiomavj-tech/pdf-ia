// Fixtures de composição OCR: pixels e PDFs inventados para teste.
const stream=(dict,s)=>'<< '+dict+' /Length '+Buffer.byteLength(s,'latin1')+' >>\nstream\n'+s+'\nendstream';
function pdf(objs){
 let s='%PDF-1.4\n',offsets=[0];
 objs.forEach((o,i)=>{offsets.push(s.length);s+=(i+1)+' 0 obj\n'+o+'\nendobj\n';});
 const xref=s.length;
 s+='xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';
 return Buffer.from(s,'latin1');
}
const raw=(v,w=2,h=2,extra='')=>stream('/Type /XObject /Subtype /Image /Width '+w+' /Height '+h+' /ColorSpace /DeviceGray /BitsPerComponent 8 '+extra,String.fromCharCode(v).repeat(w*h));
const draw=(name='Visible')=>'q 100 0 0 100 20 20 cm /'+name+' Do Q\n';
function imagesPDF(mode='ordered'){
 let content=draw()+draw('Cover')+draw()+'q 1 0 0 1 100 100 cm /NestedForm Do Q';
 const variants={
  unused:draw(),
  clip:'q 20 20 40 40 re W n 100 0 0 100 20 20 cm /Visible Do Q',
  offcrop:'q 100 0 0 100 350 350 cm /Visible Do Q',
  alpha0:'q /GS0 gs 100 0 0 100 20 20 cm /Visible Do Q',
  alphaReset:'q /GS0 gs 100 0 0 100 20 20 cm /Visible Do Q '+draw(),
  vector:draw()+'0 g 0 0 300 300 re f',
  unknownclip:'q 0 0 m 50 0 l 50 50 l h W n 100 0 0 100 20 20 cm /Visible Do Q',
  layer:'/OC /Layer1 BDC '+draw()+' EMC',
  mask:draw('Masked'),
  cycle:draw()+' /Self Do',
  badmatrix:draw()+' /BadMatrix Do',
  limit:draw().repeat(65),
  annotation:draw(),
  missing:draw()+' /Ausente Do',
  inline:draw()+' BI /W 2 /H 2 ID abc EI'
 };
 if(mode in variants)content=variants[mode];
 return pdf([
  '<< /Type /Catalog /Pages 2 0 R >>',
  '<< /Type /Pages /Kids [3 0 R] /Count 1 /MediaBox [0 0 400 400] /CropBox [10 10 300 300] >>',
  '<< /Type /Page /Parent 2 0 R /Resources << /XObject << /Unused 6 0 R /Cover 7 0 R /Visible 5 0 R /NestedForm 8 0 R /UnusedForm 9 0 R /Masked 12 0 R /Self 13 0 R /BadMatrix 14 0 R >> /ExtGState << /GS0 << /ca 0 /CA 0 >> >> >> /Contents 4 0 R '+(mode==='annotation'?'/Annots [15 0 R]':'')+' >>',
  stream('',content),
  raw(30),raw(60),raw(255,1,1),
  stream('/Type /XObject /Subtype /Form /BBox [0 0 50 50] /Matrix [2 0 0 2 10 20] /Resources << /XObject << /X 10 0 R >> >>','q 20 0 0 20 5 5 cm /X Do Q'),
  stream('/Type /XObject /Subtype /Form /BBox [0 0 100 100] /Resources << /XObject << /X 11 0 R >> >>','q 100 0 0 100 10 10 cm /X Do Q'),
  raw(90),raw(110),raw(80,2,2,'/SMask 5 0 R'),
  stream('/Type /XObject /Subtype /Form /BBox [0 0 300 300] /Resources << /XObject << /Self 13 0 R >> >>','/Self Do'),
  stream('/Type /XObject /Subtype /Form /BBox [0 0 50 50] /Matrix [1 0] /Resources << /XObject << /X 10 0 R >> >>','/X Do'),
  '<< /Type /Annot /Subtype /Redact /Rect [20 20 120 120] >>'
 ]);
}
function paintedScanPDF(visible,hidden,mode='ordered'){
 const jpeg=b=>stream('/Type /XObject /Subtype /Image /Width 1200 /Height 600 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode',b.toString('latin1'));
 const paint=name=>'q 450 0 0 225 35 100 cm /'+name+' Do Q\n';
 let content=paint('Visible')+paint('Hidden')+paint('White')+paint('Visible');
 if(mode==='covered')content=paint('Hidden')+paint('White');
 if(mode==='vector')content=paint('Hidden')+'0 g 35 100 450 225 re f';
 if(mode==='unused')content=paint('Visible');
 if(mode==='clip')content='q 35 215 450 110 re W n 450 0 0 225 35 100 cm /Visible Do Q';
 if(mode==='formclip')content='/PaintForm Do';
 return pdf([
 '<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
 '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 520 420] /Resources << /XObject << /White 7 0 R /Visible 5 0 R /Hidden 6 0 R /Unused 8 0 R /UnusedForm 9 0 R /PaintForm 10 0 R >> >> /Contents 4 0 R >>',
 stream('',content),jpeg(visible),jpeg(hidden),raw(255,1,1),jpeg(hidden),
 stream('/Type /XObject /Subtype /Form /BBox [0 0 520 420] /Resources << /XObject << /X 8 0 R >> >>','q 450 0 0 225 35 100 cm /X Do Q'),
 stream('/Type /XObject /Subtype /Form /BBox [35 215 485 325] /Resources << /XObject << /X 5 0 R >> >>','q 450 0 0 225 35 100 cm /X Do Q')
 ]);
}
function mixedCandidatePDF(mode='large'){
 const d={
  large:'q 200 0 0 200 20 20 cm /Img Do Q',
  small:'q 100 0 0 100 20 20 cm /Img Do Q',
  clipped:'q 20 20 50 50 re W n 200 0 0 200 20 20 cm /Img Do Q',
  repeated:'q 100 0 0 100 20 20 cm /Img Do Q q 100 0 0 100 20 20 cm /Img Do Q',
  rotated:'q 0 200 -200 0 220 20 cm /Img Do Q',
  lowres:'q 400 0 0 400 0 0 cm /Img Do Q',
  blocked:'q 200 0 0 200 20 20 cm /Img Do Q 0 g 20 20 200 200 re f'
 };
 return pdf([
  '<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
  '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 400 400] /Resources << /XObject << /Img 5 0 R >> >> /Contents 4 0 R >>',
  stream('',d[mode]),mode==='lowres'?raw(255,1,1):raw(30,250,200)
 ]);
}
module.exports={imagesPDF,paintedScanPDF,mixedCandidatePDF};

function redactPDF(mode='ref',single=false){
 const annotation='<< /Type /Annot /Subtype '+(mode==='escapedName'?'/R#65dact':mode==='subtypeRef'?'11 0 R':mode==='otherAnnot'?'/Text':'/Redact')+' /Rect '+(mode==='invalidRect'?'[0 0]':'[20 20 120 120]')+' /Contents (Observacao ficticia) >>';
 let ann='/Annots [9 0 R]';
 if(mode==='direct')ann='/Annots ['+annotation+']';
 if(mode==='arrayRef')ann='/Annots 10 0 R';
 if(mode==='singular')ann='/Annots '+annotation;
 if(mode==='unreferenced'||mode==='invisible')ann='';
 const content='BT /F1 12 Tf '+(mode==='invisible'?'3 Tr ':'')+'40 350 Td (MARCADOR FICTICIO DA PAGINA DE TESTE) Tj ET\n'+(mode==='noImage'?'':'q 200 0 0 200 20 20 cm /Img Do Q');
 return pdf([
  '<< /Type /Catalog /Pages 2 0 R >>',
  '<< /Type /Pages /Kids ['+(single?'3 0 R':'3 0 R 4 0 R')+'] /Count '+(single?1:2)+' /MediaBox [0 0 400 400] >>',
  '<< /Type /Page /Parent 2 0 R /Resources << /Font << /F1 7 0 R >> /XObject << /Img 8 0 R >> >> /Contents 5 0 R '+ann+' >>',
  '<< /Type /Page /Parent 2 0 R /Resources << /Font << /F1 7 0 R >> >> /Contents 6 0 R >>',
  (mode==='corruptContent'?stream('/Filter /FlateDecode','fluxo-ficticio-invalido'):stream('',content)),stream('','BT /F1 12 Tf 40 350 Td (Pagina de controle sem anotacao, texto publico ficticio.) Tj ET'),
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
  raw(30,250,200),annotation,'[9 0 R]','/Redact'
 ]);
}
module.exports.redactPDF=redactPDF;
