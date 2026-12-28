import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const ctx=vm.createContext({console});
vm.runInContext(html.slice(html.indexOf('var Legendas ='),html.indexOf('/* pescaria.js')),ctx);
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
