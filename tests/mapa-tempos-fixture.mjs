// Casos exclusivamente sintéticos de legenda; Data fixa para o cabeçalho YAML.
import fs from 'node:fs';
import vm from 'node:vm';
const instante=Date.UTC(2026,11,28,0,0,0);
class FixedDate extends Date{constructor(...a){super(...(a.length?a:[instante]));}static now(){return instante;}}
export function contexto(html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8')){
 const ctx=vm.createContext({console,URL,Date:FixedDate,setTimeout});
 vm.runInContext(html.slice(html.indexOf('var MarkdownLiteral='),html.indexOf('var ToMarkdown =')),ctx);
 vm.runInContext(html.slice(html.indexOf('var BuscaResultado='),html.indexOf('var Nomes =')),ctx);
 vm.runInContext(html.slice(html.indexOf('var Nomes ='),html.indexOf('var MakeZip =')),ctx);
 vm.runInContext(html.slice(html.indexOf('var LegendasEntrada='),html.indexOf('/* pescaria.js')),ctx);
 vm.runInContext(html.slice(html.indexOf('var Pescaria ='),html.indexOf('</script>',html.indexOf('var Tubo ='))),ctx);
 return ctx;
}
export const entradas={
 srt:'1\n00:00:01,500 --> 00:00:03,250\nPrimeira referência sintética, café.\n\n2\n00:00:03,500 --> 00:00:04,750\nComplemento do motor fictício.\n\n3\n00:00:08,000 --> 00:00:10,000\nSegunda passagem sintética.\n',
 vtt:'WEBVTT\n\n00:00.500 --> 00:02.000\nTécnica de pesca com tilápia.\n\n00:04.500 --> 00:05.750\nDeixa o like e amarra o anzol.\n',
 sbv:'0:00:01.500,0:00:03.250\nReferência de ensaio.\n\n0:00:06.000,0:00:08.000\nOutro parágrafo de ensaio.\n',
 ttml:'<tt><body><div><p begin="1500ms" dur="1750ms">Referência sintética.</p><p begin="6s" end="8s">Outro parágrafo.</p></div></body></tt>',
 json3:JSON.stringify({events:[{tStartMs:1000,dDurationMs:2000,segs:[{utf8:'Motor de estudo fictício'}]},{tStartMs:1500,dDurationMs:2600,segs:[{utf8:'estudo fictício e sensor local'}]},{tStartMs:8000,dDurationMs:1000,segs:[{utf8:'Novo parágrafo sintético'}]}]}),
 jsonSemFim:JSON.stringify({events:[{tStartMs:1000,dDurationMs:2000,segs:[{utf8:'Texto com intervalo'}]},{tStartMs:3300,segs:[{utf8:'Texto sem fim explícito'}]}]}),
 colagem:'0:04\nTexto com início informado, mas sem fim.\n0:07\nOutra fala sem fim informado.',
 texto:'Texto avulso literal <img src=x> sem indicação de tempo. Café e emoji 😀.',
 tempoInvalido:'1\n00:00:99,000 --> 00:01:45,000\nTempo inválido sintético.\n',
 ttmlRelativo:'<tt><body begin="5s"><div timeContainer="seq"><p begin="1s" end="3s">Tempo relativo fictício.</p></div></body></tt>',
 ordemInvalida:'1\n00:00:05,000 --> 00:00:06,000\nPrimeira fala.\n\n2\n00:00:01,000 --> 00:00:02,000\nSegunda fala fora da ordem.\n'
};
export function perfil(ctx,n){
 return n==='pesca'?{ehProtegida:ctx.Pescaria.temTermoDePesca,muletas:2,cta:true,sobreposicao:true,fiel:false}:
 {ehProtegida:ctx.Pescaria.temTermoDePesca,muletas:0,cta:false,sobreposicao:'temporal',fiel:true};
}
export const opcoes={
 simples:{marcarTempo:false,auditoria:false,seccoes:false,frontMatter:false},
 tempo:{marcarTempo:true,auditoria:false,seccoes:false,frontMatter:false},
 completo:{marcarTempo:true,auditoria:true,seccoes:true,frontMatter:true},
 completoSemTempo:{marcarTempo:false,auditoria:true,seccoes:true,frontMatter:true}
};
export const meta={titulo:'Título sintético <img> café',canal:'Canal de ensaio',url:'https://youtu.be/abcdefghijk',videoId:'abcdefghijk',duracao:'0:12',fonte:'legenda'};
