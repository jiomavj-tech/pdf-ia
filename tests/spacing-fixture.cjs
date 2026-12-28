// Synthetic widths 500 units, explicit matrices and text positioning.
// Coordinates checked against PDF 32000-1 §9.4.4 and §9.3.4.
const cases={
 ctmWide:{body:'q 2 0 0 1 0 0 cm BT /F1 12 Tf 1 0 0 1 30 350 Tm (AB) Tj (CD) Tj ET Q',expected:'ABCD',x:60,end:108,size:12},
 tmWide:{body:'BT /F1 12 Tf 2 0 0 1 30 350 Tm (AB) Tj (CD) Tj ET',expected:'ABCD',x:30,end:78,size:12},
 ctmNarrow:{body:'q .5 0 0 2 0 0 cm BT /F1 12 Tf 1 0 0 1 30 150 Tm (AB) Tj 1 0 0 1 48 150 Tm (CD) Tj ET Q',expected:'AB CD',x:15,end:30,size:24},
 tzQuarterGap:{body:'BT /F1 12 Tf 25 Tz 1 0 0 1 30 350 Tm (AB) Tj 1 0 0 1 34 350 Tm (CD) Tj ET',expected:'AB CD',x:30,end:37,size:12},
 tzQuarterTJ:{body:'BT /F1 12 Tf 25 Tz 1 0 0 1 30 350 Tm [(AB) -333 (CD)] TJ ET',expected:'AB CD',x:30,end:36.999,size:12},
 tzWideSmallGap:{body:'BT /F1 12 Tf 200 Tz 1 0 0 1 30 350 Tm (AB) Tj 1 0 0 1 57 350 Tm (CD) Tj ET',expected:'ABCD',x:30,end:81,size:12},
 mixedScale:{body:'BT /F1 12 Tf 2 0 0 1 30 350 Tm (AB) Tj 1 0 0 1 58 350 Tm (CD) Tj ET',expected:'AB CD',x:30,end:70,size:12},
 explicitSpacing:{body:'q 2 0 0 1 0 0 cm BT /F1 12 Tf 50 Tz 1 Tc 1 0 0 1 30 350 Tm (AB) Tj (CD) Tj ET Q',expected:'ABCD',x:60,end:88,size:12},
 literal:{body:'BT /F1 12 Tf 25 Tz 1 0 0 1 30 350 Tm (AB CD) Tj ET',expected:'AB CD',x:30,end:37.5,size:12},
 ordinary:{body:'BT /F1 12 Tf 1 0 0 1 30 350 Tm (AB) Tj (CD) Tj ET',expected:'ABCD',x:30,end:54,size:12},
 rotated:{body:'BT /F1 12 Tf 0 2 -1 0 50 30 Tm (AB) Tj (CD) Tj ET',expected:'ABCD',x:30,end:78,size:12,rotate:90}
};
function spacingPDF(mode){
 const c=cases[mode];if(!c)throw Error(mode);
 const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
  '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 400 400] '+(c.rotate?'/Rotate '+c.rotate:'')+' /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>',
  '<< /Length '+c.body.length+' >>\nstream\n'+c.body+'\nendstream',
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding /FirstChar 65 /LastChar 68 /Widths [500 500 500 500] >>'];
 let s='%PDF-1.4\n',off=[];
 for(let i=0;i<objects.length;i++){off.push(s.length);s+=(i+1)+' 0 obj\n'+objects[i]+'\nendobj\n';}
 const start=s.length;s+='xref\n0 6\n0000000000 65535 f \n'+off.map(x=>String(x).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF\n';
 return Buffer.from(s,'latin1');
}
module.exports={spacingPDF,cases};
