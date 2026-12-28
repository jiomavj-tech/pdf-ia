// PDFs fictícios produzidos de forma determinística: sem fontes ou documentos reais.
const stream=s=>'<< /Length '+Buffer.byteLength(s,'latin1')+' >>\nstream\n'+s+'\nendstream';
function pdf(objs){
  let s='%PDF-1.4\n';const offsets=[0];
  objs.forEach((o,i)=>{offsets.push(s.length);s+=(i+1)+' 0 obj\n'+o+'\nendobj\n';});
  const start=s.length;
  s+='xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF\n';
  return Buffer.from(s,'latin1');
}
const inicio='/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n';
const fim='endcmap\nCMapName currentdict /CMap defineresource pop\nend\nend';
const spaces='4 begincodespacerange\n<20> <7F>\n<0000> <00FF>\n<8100> <81FF>\n<F0000000> <F00000FF>\nendcodespacerange\n';
function cmapPDF(raw='4100418101810281038104F0000001428106810781088109'){
 const unicode=inicio+'/CMapName /FixtureUnicode def\n/CMapType 2 def\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n'+spaces+
 '6 beginbfchar\n<41> <0041>\n<0041> <00E7>\n<8101> <00E3>\n<8102> <D83DDE00>\n<F0000001> <004F>\n<42> <0042>\nendbfchar\n'+
 '3 beginbfrange\n<8103> <8104> <00660069>\n<8106> <8107> [<0041> <D83DDE01>]\n<8108> <8109> <00FF>\nendbfrange\n'+
 '1 beginbfchar\n<810A> <D800>\nendbfchar\n'+fim;
 const encoding=inicio+'/CMapName /FixtureEncoding def\n/CMapType 1 def\n/CIDSystemInfo << /Registry (Test) /Ordering (Fixture) /Supplement 0 >> def\n'+spaces+
 '13 begincidchar\n<41> 1\n<0041> 2\n<8101> 3\n<8102> 4\n<8103> 5\n<8104> 6\n<F0000001> 7\n<42> 8\n<8105> 9\n<8106> 10\n<8107> 11\n<8108> 12\n<8109> 13\nendcidchar\n'+fim;
 return pdf([
  '<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
  '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>',
  stream('BT /F1 12 Tf 40 720 Td <'+raw+'> Tj ET'),
  '<< /Type /Font /Subtype /Type0 /BaseFont /Fixture /Encoding 7 0 R /DescendantFonts [8 0 R] /ToUnicode 6 0 R >>',
  stream(unicode),stream(encoding),
  '<< /Type /Font /Subtype /CIDFontType2 /BaseFont /Fixture /CIDSystemInfo << /Registry (Test) /Ordering (Fixture) /Supplement 0 >> /DW 500 /CIDToGIDMap /Identity >>'
 ]);
}
function simplePDF(raw='4163E36F20E780'){
 return pdf([
  '<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
  '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>',
  stream('BT /F1 12 Tf 40 720 Td <'+raw+'> Tj ET'),
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'
 ]);
}
function fontPDF({ambiguous=false,remap=false,missing=false}={}){
 const font=Buffer.from(require('./cmap-font.json')[ambiguous?'ambigua':'normal'],'base64').toString('latin1');
 return pdf([
  '<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
  '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R /F2 9 0 R >> >> /Contents 4 0 R >>',
  stream('BT /F1 12 Tf 40 720 Td <0001> Tj '+(missing?'/F2 12 Tf <0001> Tj ':'')+'ET'),
  '<< /Type /Font /Subtype /Type0 /BaseFont /FixturePDFIA-Regular /Encoding /Identity-H /DescendantFonts [6 0 R] >>',
  '<< /Type /Font /Subtype /CIDFontType2 /BaseFont /FixturePDFIA-Regular /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /DW 500 /CIDToGIDMap '+(remap?'12 0 R':'/Identity')+' /FontDescriptor 7 0 R >>',
  '<< /Type /FontDescriptor /FontName /FixturePDFIA-Regular /Flags 32 /FontBBox [0 -200 500 800] /ItalicAngle 0 /Ascent 800 /Descent -200 /CapHeight 600 /StemV 80 /FontFile2 8 0 R >>',
  stream(font),
  '<< /Type /Font /Subtype /Type0 /BaseFont /UnrelatedFont /Encoding /Identity-H /DescendantFonts [10 0 R] >>',
  '<< /Type /Font /Subtype /CIDFontType2 /BaseFont /UnrelatedFont /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /DW 500 /CIDToGIDMap /Identity /FontDescriptor 11 0 R >>',
  '<< /Type /FontDescriptor /FontName /UnrelatedFont /Flags 32 /FontBBox [0 -200 500 800] /ItalicAngle 0 /Ascent 800 /Descent -200 /CapHeight 600 /StemV 80 >>',
  stream(Buffer.from([0,0,0,2]).toString('latin1'))
 ]);
}
module.exports={cmapPDF,simplePDF,fontPDF,esperado:'Açã😀fifjOBA😁ÿĀ'};

function encodedPDF(raw,encoding='',{base='Helvetica',flags,embedded=false,unicode}={}){
 const fontDesc=flags!==undefined||embedded;
 const descriptor='<< /Type /FontDescriptor /FontName /'+base+' /Flags '+(flags??32)+' /FontBBox [0 -200 500 800] /ItalicAngle 0 /Ascent 800 /Descent -200 /CapHeight 600 /StemV 80 '+(embedded?'/FontFile 7 0 R ':'')+'>>';
 const cmap=inicio+'/CMapName /FixtureSimple def\n/CMapType 2 def\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n1 begincodespacerange\n<00> <FF>\nendcodespacerange\n'+(unicode||'')+'\n'+fim;
 return pdf([
  '<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
  '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>',
  stream('BT /F1 12 Tf 40 720 Td <'+raw+'> Tj ET'),
  '<< /Type /Font /Subtype /Type1 /BaseFont /'+base+' '+(encoding?'/Encoding '+encoding:'')+' '+(fontDesc?'/FontDescriptor 6 0 R':'')+' '+(unicode?'/ToUnicode 8 0 R':'')+' >>',
  descriptor,stream('% Synthetic placeholder, deliberately unsupported'),stream(cmap)
 ]);
}
module.exports.encodedPDF=encodedPDF;

// Type0 CMap Unicode named in PDF 32000-1 Table 118.
function unicodeCMapPDF(raw,enc,{ordering='CNS1',registry='Adobe',unicode,subtype='CIDFontType0',supplement=7}={}){
 const cmap=inicio+'/CMapName /FixtureToUnicode def\n/CMapType 2 def\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n'+(unicode||'')+'\n'+fim;
 return pdf([
  '<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
  '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>',
  stream('BT /F1 12 Tf 40 720 Td <'+raw+'> Tj ET'),
  '<< /Type /Font /Subtype /Type0 /BaseFont /FixtureUnicode /Encoding /'+enc+' /DescendantFonts [6 0 R] '+(unicode?'/ToUnicode 7 0 R':'')+' >>',
  '<< /Type /Font /Subtype /'+subtype+' /BaseFont /FixtureUnicode /CIDSystemInfo << /Registry ('+registry+') /Ordering ('+ordering+') /Supplement '+supplement+' >> /DW 1000 >>',
  stream(cmap)
 ]);
}
module.exports.unicodeCMapPDF=unicodeCMapPDF;
