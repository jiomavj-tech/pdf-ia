import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const ctx=vm.createContext({console,URL});
vm.runInContext(html.slice(html.indexOf('var LegendasEntrada='),html.indexOf('/* pescaria.js')),ctx);
const {Legendas:L,LimparFala:C}=ctx;
const exemplos=[
 ['srt','1\n00:00:01,500 --> 00:00:03,250\nUma fala.\n',1.5,3.25],
 ['vtt','WEBVTT\n\n00:01.500 --> 00:03.250\nUma fala.\n',1.5,3.25],
 ['sbv','0:00:01.500,0:00:03.250\nUma fala.\n',1.5,3.25],
 ['ttml','<tt><p begin="1500ms" dur="1750ms">Uma fala.</p></tt>',1.5,3.25],
 ['json3',JSON.stringify({events:[null,{segs:null},{tStartMs:1500,dDurationMs:1750,segs:[{utf8:'Uma fala.'}]}]}),1.5,3.25]
];
for(const [f,t,a,b] of exemplos){const o=L.ler(t);assert.equal(o.formato,f);assert.equal(o.falas.length,1);assert.equal(o.falas[0].ini,a);assert.equal(o.falas[0].fim,b);assert.equal(o.falas[0].texto,'Uma fala.');}
assert.equal(L.ler(JSON.stringify({events:[null]})).falas.length,0);
const opts={fiel:true,sobreposicao:'temporal',cta:false,muletas:0};
const orig=[{ini:0,fim:1,texto:'Amém.'},{ini:4,fim:5,texto:'Amém.'},{ini:8,fim:9,texto:'Fiquem com Deus. O link na descrição é uma referência.'},{ini:10,fim:13,texto:'O texto de estudo'},{ini:12,fim:15,texto:'de estudo permanece.'}];
const limpo=C.processar(orig,opts);const texto=limpo.paragrafos.map(x=>x.texto).join(' ');
assert.equal((texto.match(/Amém/g)||[]).length,2);assert.match(texto,/Fiquem com Deus/);assert.match(texto,/O link na descrição é uma referência/);assert.match(texto,/O texto de estudo permanece/);
assert.equal(limpo.relatorio.repetidas,2);
const pesca=C.processar([{ini:null,fim:null,texto:'Deixa o like e amarra o anzol para pescar tilápia.'}],{muletas:0,cta:true,ehProtegida:()=>true});
assert.match(pesca.paragrafos[0].texto,/amarra o anzol/i);assert(!pesca.paragrafos[0].texto.includes('like'));
console.log('Legendas SRT/VTT/SBV/TTML/JSON3, unidade de tempo, perfil geral e limpeza Pesca aprovados.');

vm.runInContext(html.slice(html.indexOf('var MarkdownLiteral='),html.indexOf('var ToMarkdown =')),ctx);
vm.runInContext(html.slice(html.indexOf('var Nomes ='),html.indexOf('var MakeZip =')),ctx);
vm.runInContext(html.slice(html.indexOf('var Pescaria ='),html.indexOf('</script>',html.indexOf('var Tubo ='))),ctx);
const {Nomes:N,Pescaria:P,Tubo:T}=ctx;
assert.equal(N.arquivo('../a\\b?.pdf'),'-a-b-.pdf');
assert.equal(N.arquivo('CON.txt'),'arquivo-CON.txt');
assert.equal(T.urlDoVideo('../invalido'),'');
assert.equal(T.urlDoVideo('abcdefghijk'),'https://www.youtube.com/watch?v=abcdefghijk');
assert.equal(T.nomeArquivo({titulo:'Ensaio',videoId:'../../arquivo'},'.md'),'ensaio.md');
const title='um "título" com \\ e\nlinha';const yaml=P.frontMatter({titulo:title},P.etiquetar('tilápia'));
const titulo=yaml.split('\n').find(l=>l.startsWith('titulo: ')).slice(8);
assert.equal(JSON.parse(titulo),title);
const amb=P.frontMatter({titulo:'true'},P.etiquetar('tilápia'));
assert.match(amb,/titulo: "true"/);
console.log('Metadados YAML e IDs/nome de saída seguros aprovados.');

const encoding=vm.createContext({TextDecoder,TextEncoder,Uint8Array});
vm.runInContext(html.slice(html.indexOf('var LegendasEntrada='),html.indexOf('var Legendas =')),encoding);
const E=encoding.LegendasEntrada;
const original='1\r\n00:00:01,500 --> 00:00:03,250\r\nAção café — 😀\r\n';
const utf8=Buffer.from(original,'utf8'),le=Buffer.from(original,'utf16le'),be=Buffer.from(le).swap16();
const amostras=[utf8,Buffer.concat([Buffer.from([0xEF,0xBB,0xBF]),utf8]),Buffer.concat([Buffer.from([0xFF,0xFE]),le]),Buffer.concat([Buffer.from([0xFE,0xFF]),be])];
for(const bytes of amostras){
  const dec=E.decodificar(bytes);
  assert.equal(dec,original);
  assert.deepEqual(Buffer.from(dec,'utf8'),utf8);
  assert.equal(L.ler(dec).falas[0].texto,'Ação café — 😀');
}
for(const bytes of [Buffer.from([0xe7,0xe3,0x6f]),Buffer.from([0xc3,0x28]),Buffer.from([0xFF,0xFE,0x41]),Buffer.from([0xFF,0xFE,0x00,0x00]),le]){
  assert.throws(()=>E.decodificar(bytes),/codificação|UTF-32|NUL/);
}
assert.throws(()=>E.validarTexto('a\uD800'),/Unicode inválido/);
assert.throws(()=>E.validarTexto('a\uDC00'),/Unicode inválido/);
assert.doesNotThrow(()=>E.validarUnicode('\n '));
assert.throws(()=>E.checarLote(E.MAX_ITENS,0,'a'),/500 itens/);
assert.throws(()=>E.checarLote(0,E.MAX_CARACTERES,'a'),/milhões/);
assert.doesNotThrow(()=>E.checarLote(E.MAX_ITENS-1,E.MAX_CARACTERES-1,'a'));
console.log('UTF-8/UTF-16 BOM byte a byte, entradas inválidas, surrogate e limites de lote aprovados.');

// Metadata caps omit malformed Unicode; never introduce a replacement character.
assert.equal(N.meta('abc\uD800xyz'),'');
assert.equal(N.meta('abc\uDC00xyz'),'');
assert.equal(N.meta('a'.repeat(499)+'😀resto'),'a'.repeat(499));
assert.equal(N.meta('a'.repeat(498)+'😀resto'),'a'.repeat(498)+'😀');
assert.equal(N.meta('a'.repeat(499)+'e\u0301resto'),'a'.repeat(499));
assert.equal(N.meta('a'.repeat(497)+'👩‍💻resto'),'a'.repeat(497));
assert.equal(N.meta('dados válidos � e 😀'),'dados válidos � e 😀');
assert.equal(N.cortar('x'.repeat(61)+'😀final',62,Infinity),'x'.repeat(61));
console.log('Metadado e título abreviados em grafemas/Unicode válido; alternativa malformada omitida sem inventar valor.');

// Strict source parser: one canonical address, not a substring or ambiguous identifier.
const idA='abcdefghijk',idB='lmnopqrstuv',plId='PLabcdefghijklm';
const canA='https://www.youtube.com/watch?v='+idA,canB='https://www.youtube.com/watch?v='+idB,canPl='https://www.youtube.com/playlist?list='+plId;
for(const u of [
 'https://youtu.be/'+idA+'?si=NAO_ENVIAR',
 'youtube.com/watch?v='+idA,
 'HTTP://WWW.YOUTUBE.COM/watch?v='+idA+'&t=29',
 'https://youtube.com/shorts/'+idA,
 'https://m.youtube.com/live/'+idA,
 'https://music.youtube.com/watch?v='+idA,
 'https://www.youtube.com/embed/'+idA,
 'https://youtube.com/v/'+idA
]){
 const got=T.acharEnderecos(u);assert.equal(got.length,1,u);assert.equal(got[0].url,canA,u);assert.equal(got[0].videoId,idA);
}
for(const u of ['https://www.youtube.com/playlist?list='+plId,'https://youtube.com/watch?list='+plId,plId]){
 const f=T.acharEnderecos(u)[0];assert.equal(f.url,canPl);assert.equal(f.playlist,plId);assert(T.ehPlaylist(u));
}
const mixed=T.acharEnderecos('Veja (https://youtu.be/'+idA+'?si=NAO_ENVIAR), '+canB+'. '+canA);
assert.deepEqual(Array.from(mixed,f=>f.url),[canA,canB]);
const rawIds=T.acharEnderecos(idA+', '+idB+' '+plId);
assert.deepEqual(Array.from(rawIds,f=>f.url),[canA,canB,canPl]);
const group=T.acharEnderecos(canA+'&list='+plId)[0];assert.equal(group.url,canA);assert.equal(group.playlist,plId);assert.equal(group.tipo,'video');
assert.equal(T.urlDaLista('bad'),'');
for(const u of [
 'https://youtu.be/'+idA+'ZZ',
 'https://youtube.com/shorts/'+idA+'/extra',
 'https://notyoutube.com/watch?v='+idA,
 'https://youtube.com.example.invalid/watch?v='+idA,
 'https://youtube.com@evil.invalid/watch?v='+idA,
 'https://user@youtube.com/watch?v='+idA,
 'https://youtube.com:443/watch?v='+idA,
 'https://%79outube.com/watch?v='+idA,
 'https://youtube.com./watch?v='+idA,
 'ftp://youtube.com/watch?v='+idA,
 'javascript:https://youtube.com/watch?v='+idA,
 'https://example.invalid/?url=https://youtube.com/watch?v='+idA,
 'https://example.invalid/(https://youtube.com/watch?v='+idA+')',
 'https://youtube.com/x/../watch?v='+idA,
 'https://youtube.com/watch?v='+idA+'&v='+idB,
 'https://youtube.com/watch?v='+idA+'&%76='+idA,
 'https://youtu.be/'+idA+'?v='+idB,
 'https://youtube.com/watch?v='+idA+'&list=bad',
 'https://youtube.com/playlist?list='+plId+'&list='+plId,
 'https://youtube.com/playlist?list='+plId+'&v='+idA,
 'https://youtube.com/watch?v='+idA+'%00',
 'https://youtu.be/abcdefghij',
 'palavra não relacionada '+idA
]){
 assert.equal(T.acharEnderecos(u).length,0,u);assert.equal(T.idDoVideo(u),null,u);assert.equal(T.idDaLista(u),null,u);
}
assert.equal(T.acharEnderecos({toString(){throw Error('não chamar');}}).length,0);
console.log('Origem YouTube estrita: host/caminho/ID completo, sem esquema→HTTPS, playlist, parâmetros duplicados/conflito, nested e ID truncado rejeitados.');

// Local admission and conversion preflight share the import/repeater quota checks.
assert.equal(E.admitir(E.MAX_ITENS-1,E.MAX_CARACTERES-2,'😀'),'😀');
assert.throws(()=>E.admitir(E.MAX_ITENS,0,'a'),/500 itens/);
assert.throws(()=>E.admitir(0,E.MAX_CARACTERES-1,'😀'),/milhões/);
for(const bad of ['','\u0000','a\uD800','a\uDC00',42])assert.throws(()=>E.admitir(0,0,bad));
assert.equal(E.validarLote(['Ação','😀','Texto']),11);
assert.throws(()=>E.validarLote(Array.from({length:501},()=> 'x')),/500 itens/);
assert.throws(()=>E.validarLote(['válido','x\u0000y']),/NUL/);
assert.throws(()=>E.validarLote(['válido','x\uD800']),/Unicode inválido/);
assert.throws(()=>E.validarLote('texto'),/Seleção inválida/);
console.log('Admissão e preflight local: limites reais 500/32M, surrogate, NUL, tipo e seleção cumulativa.');

// Only format/word-count metadata is cached; exported bodies and parser results are not.
const S=ctx.LegendasResumo;
const benchItems=Array.from({length:20},(_,i)=>({legenda:Array.from({length:250},(_,j)=>'Uma fala sintética de validação local número '+i+'-'+j+'.').join('\n')}));
const oldSummary=t=>L.ler(t).formato+' · '+t.trim().split(/\s+/).length;
let mark=performance.now(),baseline=[];
for(let r=0;r<20;r++)baseline=benchItems.map(it=>oldSummary(it.legenda));
const baselineMs=performance.now()-mark;
let parses=0,originalLer=L.ler;L.ler=(...args)=>{parses++;return originalLer(...args);};
mark=performance.now();let cached=[];
for(let r=0;r<20;r++)cached=benchItems.map(it=>{
 const x=S.obter(it);assert.deepEqual(Array.from(Object.keys(x)),['formato','palavras']);return x.formato+' · '+x.palavras;
});
const cacheMs=performance.now()-mark;
assert.deepEqual(cached,baseline);assert.equal(parses,20);
const sample={legenda:' \tAção 😀\r\nbola '};
const first=S.obter(sample);assert.equal(first.palavras,3);assert.equal(S.obter(sample),first);
sample.legenda='WEBVTT\n\n00:00.000 --> 00:02.000\nTexto novo.';S.invalidar(sample);
const second=S.obter(sample);assert.equal(second.formato,'vtt');assert.notEqual(first,second);
sample.legenda='Outro texto.';const parsed=L.ler(sample.legenda),beforeDefine=parses;
const third=S.definir(sample,parsed);assert.equal(third.formato,'texto');assert.equal(third.palavras,2);
assert.equal(S.obter(sample),third);assert.equal(parses,beforeDefine);
S.invalidar(sample);assert.notEqual(S.obter(sample),third);assert.equal(parses,beforeDefine+1);
L.ler=originalLer;
console.log('Resumo efêmero benchmark: 20 legendas /',benchItems.reduce((n,i)=>n+i.legenda.length,0),'chars / 20 redraws; antes 400 parses',Math.round(baselineMs),'ms, cache 20 parses',Math.round(cacheMs),'ms; contagem/formato iguais, invalidação/sem texto cacheado aprovados.');

// JSON escape decoding can introduce invalid Unicode although the raw bytes are ASCII.
const jsonBadSur=String.raw`{"events":[{"tStartMs":0,"dDurationMs":1000,"segs":[{"utf8":"A\ud800B"}]}]}`;
const jsonBadLow=String.raw`{"events":[{"tStartMs":0,"dDurationMs":1000,"segs":[{"utf8":"A\udc00B"}]}]}`;
const jsonBadNul=String.raw`{"events":[{"tStartMs":0,"dDurationMs":1000,"segs":[{"utf8":"A\u0000B"}]}]}`;
const splitPair=String.raw`{"events":[{"tStartMs":0,"dDurationMs":1000,"segs":[{"utf8":"\ud83d"},{"utf8":"\ude00"}]}]}`;
const escapedKey=String.raw`{"\u0065vents":[{"tStartMs":0,"dDurationMs":1000,"segs":[{"utf8":"A\ud800B"}]}]}`;
for(const bad of [jsonBadSur,jsonBadLow,jsonBadNul,splitPair,escapedKey]){
 assert.doesNotThrow(()=>E.validarTexto(bad)); // raw ASCII alone does not prove validity
 assert.throws(()=>E.admitir(0,0,bad),/JSON3.*(?:Unicode inválido|NUL)/);
 assert.throws(()=>E.validarLote(['válido',bad]),/JSON3.*(?:Unicode inválido|NUL)/);
 assert.throws(()=>L.ler(bad),/JSON3.*(?:Unicode inválido|NUL)/);
}
const jsonPair=String.raw`{"events":[{"tStartMs":0,"dDurationMs":1000,"segs":[{"utf8":"A\ud83d\ude00B"}]}]}`;
const jsonLiteralEscape=String.raw`{"events":[{"tStartMs":0,"dDurationMs":1000,"segs":[{"utf8":"A\\ud800B"}]}]}`;
const jsonLiteralReplacement=String.raw`{"events":[{"tStartMs":0,"dDurationMs":1000,"segs":[{"utf8":"A\ufffdB"}]}]}`;
for(const [raw,wanted] of [[jsonPair,'A😀B'],[jsonLiteralEscape,'A\\ud800B'],[jsonLiteralReplacement,'A�B']]){
 assert.equal(E.admitir(0,0,raw),raw);
 assert.equal(E.validarLote([raw]),raw.length);
 assert.equal(L.ler(raw).falas[0].texto,wanted);
 assert.equal(L.lerJson3Dados(JSON.parse(raw))[0].texto,wanted);
 assert.deepEqual(Buffer.from(L.ler(raw).falas[0].texto,'utf8'),Buffer.from(wanted,'utf8'));
}
console.log('JSON3 Unicode decodificado: surrogate/NUL/pares partidos/chave escapada rejeitados; emoji válido, barra literal e U+FFFD informado preservados byte a byte.');

// Preview slicing must not split a surrogate pair or CRLF and never changes source bytes.
const previaCtx=vm.createContext({});
vm.runInContext(html.slice(html.indexOf('  function limCortePrevia('),html.indexOf('  function previaResultado(')),previaCtx);
const corte=previaCtx.limCortePrevia;
for(const texto of ['A'.repeat(11999)+'😀'+ 'B'.repeat(11999)+'\r\nFINAL','A'.repeat(11999)+'\r\n'+'B'.repeat(11999)+'😀FINAL']){
  let i=0,partes=[];while(i<texto.length){const f=corte(texto,i,i+12000);assert(f>i&&f-i<=12000);partes.push(texto.slice(i,f));i=f;}
  assert.equal(partes.join(''),texto);for(let j=0;j<partes.length-1;j++){assert(!/[\uD800-\uDBFF]$/.test(partes[j]));assert(!/^[\uDC00-\uDFFF]/.test(partes[j+1]));assert(!(partes[j].endsWith('\r')&&partes[j+1].startsWith('\n')));}
}
assert.equal(corte('a'.repeat(2999)+'😀b',0,3000),2999);
console.log('Prévia: limites exatos 3k/12k, pares surrogate e CRLF preservados, reconstrução integral.');

// Exact byte lengths follow UTF-8, including CRLF, emoji, combining accents and replacement.
const metricCtx=vm.createContext({});
vm.runInContext(html.slice(html.indexOf('  function medirTexto('),html.indexOf('  function adicionarEstatistica(')),metricCtx);
for(const texto of ['', 'Ação 😀\r\n', 'e\u0301', '漢字', 'a\uD800z', 'A\r\nB']){const m=metricCtx.medirTexto(texto);assert.equal(m.bytes,Buffer.byteLength(texto,'utf8'));assert.equal(m.chars,[...texto].length);}
const cmp=(a,b)=>JSON.parse(JSON.stringify(metricCtx.compararQuantidade(a,b,'menor','maior','igual','incerto')));
assert.deepEqual(cmp(100,60),{valor:'40%',rotulo:'menor'});assert.deepEqual(cmp(100,160),{valor:'60%',rotulo:'maior'});assert.deepEqual(cmp(100,100),{valor:'0%',rotulo:'igual'});assert.deepEqual(cmp(0,20),{valor:'—',rotulo:'incerto'});assert.deepEqual(cmp(1000,1001),{valor:'<1%',rotulo:'maior'});
console.log('Métricas: UTF-8 exato em acentos/emoji/CRLF/Unicode inválido substituído, maior/menor/igual/indisponível e variação abaixo de 1%.');

// Local-import provenance is independent of conversion counts, snapshots,
// selection, and unknown totals; no omitted filename or text enters notes.
const origemCtx=vm.createContext({});
vm.runInContext(html.slice(html.indexOf('  var ResumoImportacaoYT='),html.indexOf('  var ytImportacaoFila=')),origemCtx);
const Y=origemCtx.ResumoImportacaoYT;
const vazioY=Y.vazio();assert.equal(Y.tem(vazioY),false);
const fonteY=Object.assign(Y.vazio(),{fontesRecusadas:2,fontesPendentes:1,fontesIgnoradas:3,nome:'NAO_EXPORTAR'});
const entradaY=Object.assign(Y.vazio(),{entradasRecusadas:4,entradasPendentes:5,legenda:'NAO_EXPORTAR'});
const combinadoY=Y.somar(fonteY,entradaY);assert.equal(Y.tem(combinadoY),true);
assert.deepEqual(JSON.parse(JSON.stringify(combinadoY)),{fontesIgnoradas:3,fontesRecusadas:2,fontesPendentes:1,entradasRecusadas:4,entradasPendentes:5});
const snapshotY=Object.assign({},combinadoY),notaY=Y.nota(snapshotY);
assert.match(notaY,/3 fonte\(s\) de extensão não admitida/);assert.match(notaY,/2 fonte\(s\) local\(is\) recusada/);
assert.match(notaY,/1 fonte\(s\) escolhida\(s\) não inspecionada/);assert.match(notaY,/4 entrada\(s\) de lote identificado recusada/);assert.match(notaY,/5 entrada\(s\) de lote identificado não processada/);
assert.match(notaY,/não permite inferir quantas transcrições faltam/);assert.match(notaY,/não são contagem de resultados convertidos/);assert(!notaY.includes('NAO_EXPORTAR'));
assert(!Y.nota(entradaY).includes('não permite inferir'));assert.equal(Y.somar(combinadoY,entradaY).entradasPendentes,10);assert.equal(snapshotY.entradasPendentes,5);assert.equal(combinadoY.entradasPendentes,5);
console.log('Proveniência local de legendas: fontes/extensões e entradas conhecidas separadas; agregação imutável, snapshot e nota sem conteúdo omitido.');

// Same byte reader, distinct cancellation callbacks for PDF/ZIP and subtitles.
const leituraCtx=vm.createContext({Uint8Array,Error,setTimeout});
vm.runInContext(html.slice(html.indexOf('  async function lerBytesLocal('),html.indexOf('  async function run(files)')),leituraCtx);
const dadosLidos=Buffer.alloc(9*1024*1024+17,0x41),blobLido=new Blob([dadosLidos]);dadosLidos[0]=0x41;
let fatiasLidas=[],pararPDF=true,pararYT=false;
const fakeLido={size:blobLido.size,arrayBuffer:()=>blobLido.arrayBuffer(),slice:(i,j)=>{fatiasLidas.push([i,j]);return blobLido.slice(i,j);}};
const lidoIntegral=await leituraCtx.lerBytesLocal(fakeLido,()=>{},()=>pararYT);
assert.equal(Buffer.compare(Buffer.from(lidoIntegral),dadosLidos),0);assert.equal(fatiasLidas.length,3);
fatiasLidas=[];await assert.rejects(leituraCtx.lerBytesLocal(fakeLido,()=>{},()=>pararPDF),{code:'local-read-canceled'});assert.equal(fatiasLidas.length,0);
await assert.rejects(leituraCtx.lerBytesLocal(fakeLido,()=>{pararYT=true;},()=>pararYT),{code:'local-read-canceled'});assert.equal(fatiasLidas.length,1);
pararPDF=false;pararYT=false;
await assert.rejects(leituraCtx.lerBytesLocal({...fakeLido,slice:(i,j)=>blobLido.slice(i,j-1)},()=>{},()=>false),/Leitura incompleta/);
await assert.rejects(leituraCtx.lerBytesLocal({size:10,arrayBuffer:async()=>new ArrayBuffer(9)},()=>{},()=>false),/Leitura incompleta/);
console.log('Leitura cooperativa local: igualdade integral, cancelamento independente PDF/legenda e recusa de leitura curta.');
