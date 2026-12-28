// PDF técnico fictício com quebras, compostos, fontes e páginas distintas.
const rows1=[
 [40,740,12,'F1','ar-'],[40,725,12,'F1','condicionado'],
 [40,680,12,'F1','vídeo-'],[40,665,12,'F1','porteiro'],
 [40,620,12,'F1','cons-'],[40,605,12,'F1','trução'],
 [40,560,12,'F1','cons\u00AD'],[40,545,12,'F1','trução'],
 [40,500,12,'F1','guarda-'],[40,485,12,'F1','chuva'],
 [40,440,12,'F1','220-'],[40,425,12,'F1','240 V'],
 [40,380,12,'F1','GZ-'],[40,365,12,'F1','4'],
 [40,320,12,'F1','manual-'],[40,305,12,'F2','capítulo'],
 [40,260,12,'F1','título-'],[40,245,18,'F1','grande'],
 [40,200,12,'F1','coluna-'],[280,185,12,'F1','outra'],
 [40,100,12,'F1','fim-']
];
const rows2=[[40,750,12,'F1','seguinte']];
const content=rows=>rows.map(([x,y,size,font,t])=>'BT /'+font+' '+size+' Tf '+x+' '+y+' Td ('+t.replace(/[()\\]/g,'\\$&')+') Tj ET').join('\n');
const stream=s=>'<< /Length '+Buffer.byteLength(s,'latin1')+' >>\nstream\n'+s+'\nendstream';
function hifensPDF(){
 const objs=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>',
 '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 640 800] /Resources << /Font << /F1 7 0 R /F2 8 0 R >> >> /Contents 5 0 R >>',
 '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 640 800] /Resources << /Font << /F1 7 0 R /F2 8 0 R >> >> /Contents 6 0 R >>',
 stream(content(rows1)),stream(content(rows2)),
 '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
 '<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>'];
 let s='%PDF-1.4\n',offs=[0];objs.forEach((o,i)=>{offs.push(s.length);s+=(i+1)+' 0 obj\n'+o+'\nendobj\n';});
 const xref=s.length;
 s+='xref\n0 '+offs.length+'\n0000000000 65535 f \n'+offs.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offs.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';
 return Buffer.from(s,'latin1');
}
module.exports={hifensPDF,original:rows1.map(r=>r[4]).join('\n')+'\n\n'+rows2.map(r=>r[4]).join('\n')};
