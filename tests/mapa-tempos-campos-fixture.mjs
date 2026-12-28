// Synthetic timestamps; preserve historical rendering, only origin confidence changes.
const vtt=(a,b)=>'WEBVTT\n\n'+a+' --> '+b+'\nTexto sintético de estudo.\n';
const srt=(a,b)=>'1\n'+a+' --> '+b+'\nTexto sintético de estudo.\n';
const sbv=(a,b)=>a+','+b+'\nTexto sintético de estudo.\n';
const xml=(a,b)=>'<tt><p begin="'+a+'" end="'+b+'">Texto sintético de estudo.</p></tt>';
const json=(a,b)=>JSON.stringify({events:[{tStartMs:a,dDurationMs:b,segs:[{utf8:'Texto sintético de estudo.'}]}]});
export const casos={
 vttCurto:{entrada:vtt('0:1.1','0:2.2'),ok:false},
 vttVirgula:{entrada:vtt('00:01,000','00:02,000'),ok:false},
 vttFracCurta:{entrada:vtt('00:01.00','00:02.00'),ok:false},
 vttHoraCurta:{entrada:vtt('1:02:03.000','1:02:04.000'),ok:false},
 vttSegCurto:{entrada:vtt('00:1.000','00:2.000'),ok:false},
 vttMin60:{entrada:vtt('60:01.000','61:02.000'),ok:false},
 vttSeg60:{entrada:vtt('00:60.000','01:02.000'),ok:false},
 vttValido:{entrada:vtt('01:02:03.000','01:02:04.000'),ok:true,ini:3723,fim:3724},
 vttFronteira:{entrada:vtt('00:59.999','01:00.000'),ok:true,ini:59.999,fim:60},
 srtMin60:{entrada:srt('00:60:00,000','01:00:02,000'),ok:false},
 sbvSeg60:{entrada:sbv('0:00:60.000','0:01:02.000'),ok:false},
 xmlCurto:{entrada:xml('1:2','1:3'),ok:false},
 xmlVirgula:{entrada:xml('00:00:01,500','00:00:02,250'),ok:false},
 xmlHoraCurta:{entrada:xml('1:02:03','1:02:04'),ok:false},
 xmlMin60:{entrada:xml('00:60:00','01:00:02'),ok:false},
 xmlSeg60:{entrada:xml('00:00:60','00:01:02'),ok:false},
 xmlValido:{entrada:xml('00:00:01.5','00:00:03.25'),ok:true,ini:1.5,fim:3.25},
 xmlOffset60:{entrada:xml('60s','62s'),ok:true,ini:60,fim:62},
 jsonNeg:{entrada:json(-1000,2000),ok:false},
 jsonUnsafe:{entrada:json(9007199254740991,2000),ok:false}
};
