// All content, fonts and glyph procedures here are fictitious.
const marker='MARCADOR_TR7_NAO_PINTADO',visible='TEXTO VISIVEL';
const stream=(s,d='')=>'<< '+d+' /Length '+Buffer.byteLength(s,'latin1')+' >>\nstream\n'+s+'\nendstream';
const tx=(t,mode=0,font='F1',y=250)=>'BT /'+font+' 12 Tf '+mode+' Tr 1 0 0 1 50 '+y+' Tm ('+t+') Tj ET ';
const img='q 24 0 0 24 100 100 cm /Im Do Q ';
function clipTextPDF(mode='hidden'){
 const objs=new Map(),add=(id,v)=>objs.set(id,v),two=mode==='twoPages',type3=mode.startsWith('type3');
 const resources='/Resources << /Font << /F1 5 0 R >> /XObject << /Fm 8 0 R /Im 9 0 R >> >>';
 add(1,'<< /Type /Catalog /Pages 2 0 R >>');
 add(2,'<< /Type /Pages /Kids [3 0 R '+(two?'12 0 R':'')+'] /Count '+(two?2:1)+' /MediaBox [0 0 300 400] >>');
 add(3,'<< /Type /Page /Parent 2 0 R '+resources+' /Contents 4 0 R >>');
 if(type3){
   const procs=mode==='type3NoProc'?'<< >>':'<< /A 6 0 R >>';
   const enc=mode==='type3NoDiff'?'/WinAnsiEncoding':mode==='type3BadDiff'?'<< /Type /Encoding /Differences [65 /A 66] >>':'<< /Type /Encoding /Differences [65 /A] >>';
   const matrix=mode==='type3BadMatrix'?'[0 0 0 0 0 0]':'[0.001 0 0 0.001 0 0]';
   add(5,'<< /Type /Font /Subtype /Type3 /Name /F1 /FontBBox [0 0 500 700] /FontMatrix '+matrix+' /CharProcs '+procs+' /Encoding '+enc+' /FirstChar 65 /LastChar 65 /Widths [500] /Resources << >> >>');
   add(6,stream('500 0 d0 0 0 500 700 re f'));
 }else add(5,'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
 const formBody=mode==='inherited'?'BT /F1 12 Tf 1 0 0 1 50 250 Tm ('+marker+') Tj ET':'q '+tx(marker,7)+'Q';
 add(8,stream(formBody,'/Type /XObject /Subtype /Form /BBox [0 0 300 400]'));
 add(9,stream('abcdefghijkl','/Type /XObject /Subtype /Image /Width 2 /Height 2 /ColorSpace /DeviceRGB /BitsPerComponent 8'));
 const control=tx(visible,0,'F1',220);let body;
 if(type3){body='q '+tx(mode==='type3Code'?'B':'A',mode==='type3Mode0'?0:7)+'Q '+(mode==='type3Image'?img:'');}
 else if(/^mode[0-6]$/.test(mode))body='q '+tx(marker,Number(mode.slice(4)))+'Q '+control;
 else if(mode==='unused')body='q 7 Tr Q '+control;
 else if(mode==='empty')body='q '+tx('',7)+'Q '+control;
 else if(mode==='literal')body=tx('TEXTO 7 Tr LITERAL',0);
 else if(mode==='paintAfter')body='q '+tx(marker,7)+'0 0 300 400 re f Q '+control;
 else if(mode==='TJ')body='q BT /F1 12 Tf 7 Tr 1 0 0 1 50 250 Tm [('+marker+') -30 (OUTRO)] TJ ET Q '+control;
 else if(mode==='quote')body="q BT /F1 12 Tf 7 Tr 14 TL 1 0 0 1 50 250 Tm ("+marker+") ' ET Q "+control;
 else if(mode==='doubleQuote')body='q BT /F1 12 Tf 7 Tr 14 TL 1 0 0 1 50 250 Tm 0 0 ('+marker+') " ET Q '+control;
 else if(mode==='form')body='/Fm Do '+control;
 else if(mode==='unusedForm')body=control;
 else if(mode==='inherited')body='q 7 Tr /Fm Do Q '+control;
 else body='q '+tx(marker,7)+'Q '+control+(mode==='hiddenImage'?img:'');
 add(4,stream(body));
 if(two){add(12,'<< /Type /Page /Parent 2 0 R '+resources+' /Contents 13 0 R >>');add(13,stream(control));}
 let s='%PDF-1.4\n',off=new Map();for(const [id,obj] of [...objs].sort((a,b)=>a[0]-b[0])){off.set(id,s.length);s+=id+' 0 obj\n'+obj+'\nendobj\n';}
 const start=s.length,max=Math.max(...off.keys());s+='xref\n0 '+(max+1)+'\n0000000000 65535 f \n';
 for(let i=1;i<=max;i++)s+=off.has(i)?String(off.get(i)).padStart(10,'0')+' 00000 n \n':'0000000000 00000 f \n';
 s+='trailer\n<< /Size '+(max+1)+' /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF\n';return Buffer.from(s,'latin1');
}
module.exports={clipTextPDF,marker,visible};
