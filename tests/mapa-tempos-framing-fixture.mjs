// Only fictitious captions; expected origin strictness, not new export text.
export const casos={
 negativo:{entrada:'1\n-00:01.000 --> 00:02.000\nReferência sintética negativa.\n',ok:false},
 prefixo:{entrada:'1\nnota 00:01.000 --> 00:02.000\nReferência sintética prefixada.\n',ok:false},
 sufixo:{entrada:'1\n00:01.000 --> 00:02.0009\nReferência sintética truncada.\n',ok:false},
 duplaConfig:{entrada:'WEBVTT\n\n00:01.000 --> 00:02.000 line:90% line:20%\nReferência sintética duplicada.\n',ok:false},
 vtt:{entrada:'WEBVTT\n\n00:01.500 --> 00:03.250 line:90% position:50%,center align:center\nReferência sintética válida.\n',ok:true,ini:1.5,fim:3.25},
 srtCoord:{entrada:'1\n00:00:01,500 --> 00:00:03,250 X1:10 X2:100 Y1:20 Y2:40\nReferência sintética com coordenadas.\n',ok:true,ini:1.5,fim:3.25},
 sbv:{entrada:'0:00:01.500,0:00:03.250\nReferência sintética SBV.\n',ok:true,ini:1.5,fim:3.25},
 ttmlDuplo:{entrada:'<tt><p begin="1s" begin="9s" end="10s">Referência sintética dupla.</p></tt>',ok:false},
 ttmlPseudo:{entrada:'<tt><p data-begin="1s" end="2s">Referência sintética de atributo.</p></tt>',ok:false},
 ttmlPrefixo:{entrada:'<tt><p data-begin="1s" begin="5s" end="6s">Referência sintética de prefixo.</p></tt>',ok:false},
 ttmlDuploFim:{entrada:'<tt><p begin="1s" end="2s" end="5s">Referência sintética de fim duplo.</p></tt>',ok:false},
 ttmlDurCurta:{entrada:'<tt><p begin="1s" end="10s" dur="2s">Referência sintética de duração incompatível.</p></tt>',ok:false},
 ttmlFimMenor:{entrada:'<tt><p begin="1s" end="3s" dur="10s">Referência sintética de fim menor.</p></tt>',ok:true,ini:1,fim:3},
 ttmlAninhado:{entrada:'<tt><p begin="1s" end="5s">Referência sintética <p begin="2s" end="3s">aninhada.</p></p></tt>',ok:false},
 ttmlAspa:{entrada:"<tt><p begin=\"1s\" end='2s' dur=\"5s\">Referência sintética com fim não lido.</p></tt>",ok:false},
 ttmlExato:{entrada:'<tt><p xml:id="ficticio" begin="1500ms" dur="1750ms">Referência sintética exata.</p></tt>',ok:true,ini:1.5,fim:3.25}
};
