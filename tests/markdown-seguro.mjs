import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import MarkdownIt from 'markdown-it';
import {encodedPDF} from './cmap-fixture.cjs';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const ctx=vm.createContext({URL,TextEncoder,TextDecoder,Uint8Array,Uint16Array,Uint32Array,Int32Array,DataView,Blob,Response,DecompressionStream,CompressionStream,crypto,atob,btoa,setTimeout,console});
vm.runInContext(html.slice(html.indexOf('var PDFText ='),html.indexOf('/* zip.js')),ctx);
vm.runInContext(html.slice(html.indexOf('var Nomes ='),html.indexOf('var MakeZip =')),ctx);
vm.runInContext(html.slice(html.indexOf('var Pescaria ='),html.indexOf('</script>',html.indexOf('var Tubo ='))),ctx);
const renderer=new MarkdownIt({html:true,linkify:true,typographer:false});
function all(tokens){return tokens.flatMap(t=>[t,...all(t.children||[])]);}
function verify(md,{links=[],comments=[]}={}){
 const tokens=all(renderer.parse(md,{}));
 const active=tokens.filter(t=>['html_block','html_inline','image','link_open'].includes(t.type));
 assert.deepEqual(active.filter(t=>t.type==='link_open').map(t=>t.attrGet('href')),links);
 assert.deepEqual(active.filter(t=>t.type.startsWith('html_')).map(t=>t.content.trim()),comments);
 assert.equal(active.filter(t=>t.type==='image').length,0);
 const rendered=renderer.render(md);
 assert(!/<(?:img|iframe|script|video|audio|object|embed|form|style|svg)\b/i.test(rendered));
 return tokens;
}
const samples=[
 '<img src="https://example.invalid/a.png" onerror="fixture()">',
 '<iframe src="https://example.invalid/panel"></iframe>',
 '<script>fixture()</script>',
 '![imagem](https://example.invalid/a.png)',
 '![imagem][ref]',
 '[ref]: https://example.invalid/r',
 '[link](https://example.invalid/info)',
 '[link](javascript:fixture())',
 '<https://example.invalid/a>',
 'https://example.invalid/a?q=1&b=2',
 'www.example.com/a',
 'mail@example.com',
 'https://exemplo.invalid/a|b',
 '&lt;img src=fixture.png&gt;',
 '`marcação` e **literal**',
 '[x]: <https://example.invalid/x>',
 '---','===','- lista literal','1. numeração literal','> frase literal','## cabeçalho literal',
 'https://example.invalid/``abc`',
 'https://example.invalid/long'+ 'x'.repeat(64000),
 'domínio.com e 192.168.0.1',
 'A\\[literal] [x][ref]'
];
for(const s of samples){
 const md=ctx.MarkdownLiteral.text(s),tokens=verify(md);
 const assembled=tokens.filter(t=>t.type==='text'||t.type==='code_inline').map(t=>t.content).join('');
 assert.equal(assembled,s,'texto visível: '+s.slice(0,70));
}
const malicious=samples[0]+' '+samples[3];
const pdf=await ctx.PDFText.extract(Uint8Array.from(encodedPDF(Buffer.from(malicious,'ascii').toString('hex'),'/WinAnsiEncoding')));
assert.equal(pdf.pages[0].lines.map(l=>l.text).join('\n'),malicious);
const pdfMd=ctx.ToMarkdown.convert(pdf.pages,{pageMarks:true});
verify(pdfMd,{comments:['<!-- página 1 -->']});
assert.match(pdfMd,/&lt;img/);
assert.equal(ctx.Hifens.reconstruir(pdf.pages[0].lines,'original',ctx.Hifens.stats('original')),malicious);
// Real table structure retained, literal cells inert.
const makeLine=(a,b,n)=>({text:a+'  '+b,size:10,y:120-n*12,parts:[{text:a,x:20},{text:b,x:240}],cells:[{text:a,x:20},{text:b,x:240}]});
const table=ctx.ToMarkdown.convert([{n:1,lines:[makeLine('Item','Valor',0),makeLine('[ref]','10',1),makeLine('https://example.invalid/x','20',2),makeLine('<img>','30',3)]}],{});
const tokens=verify(table);assert(tokens.some(t=>t.type==='table_open'));
assert.match(renderer.render(table),/&lt;img&gt;/);
const tags=ctx.Pescaria.etiquetar('tilápia');
const limpo={paragrafos:[{texto:malicious,ini:2}],relatorio:{palavrasBrutas:3,repetidas:0,muletas:0,ctaRemovidas:[samples[1]],ctaAparadas:[{antes:samples[3],depois:samples[2]}],palavrasFinais:2}};
const bad={titulo:samples[0],canal:samples[1],url:'https://example.invalid/fixture',videoId:'abcdefghijk',fonte:'legenda'};
const opts={frontMatter:true,seccoes:false,marcarTempo:true,auditoria:true};
const badMd=ctx.Tubo.markdown(bad,limpo,tags,opts,ctx.Pescaria);
verify(badMd);
const yamlTitle=badMd.split('\n').find(l=>l.startsWith('titulo: ')).slice(8);
assert.equal(JSON.parse(yamlTitle),bad.titulo);
assert(ctx.Tubo.texto(bad,limpo,tags,opts,ctx.Pescaria).includes(malicious));
const good={...bad,titulo:'Fonte autorizada',canal:'Canal',url:'https://youtu.be/abcdefghijk?si=fixture'};
const goodMd=ctx.Tubo.markdown(good,limpo,tags,{...opts,frontMatter:false},ctx.Pescaria);
verify(goodMd,{links:['https://www.youtube.com/watch?v=abcdefghijk','https://www.youtube.com/watch?v=abcdefghijk&t=2s']});
for(const url of ['https://youtube.com.example.invalid/watch?v=abcdefghijk','https://youtube.com@example.invalid/watch?v=abcdefghijk','https://www.youtube.com/watch?v=zzzzzzzzzzz','https://www.youtube.com/watch?v=abcdefghijk%29','https://www.youtube.com/watch?v=abcdefghijk&v=zzzzzzzzzzz','https://youtu.be/abcdefghijkZZ','https://youtu.be/abcdefghijk?v=zzzzzzzzzzz','https://notyoutube.com/watch?v=abcdefghijk','javascript:fixture()']){
 verify(ctx.Tubo.markdown({...good,url},limpo,tags,{...opts,frontMatter:false},ctx.Pescaria));
}
const dividir=new Function(html.slice(html.indexOf('  function dividirEmBlocos('),html.indexOf('  var batchResults='))+';return dividirEmBlocos')();
const assembled='início\n'+ctx.MarkdownLiteral.text(samples.at(-3))+'\nfim\n'+ctx.MarkdownLiteral.text(samples[3])+'\n';
const blocks=dividir(assembled,8000,'teste','.md');assert(blocks.length>1);
assert.equal(blocks.map(b=>b.text.slice(b.text.indexOf('\n\n')+2)).join(''),assembled);
blocks.forEach((b,i)=>verify(b.text,{comments:[`<!-- teste · bloco ${i+1} de ${blocks.length} -->`]}));
console.log('Markdown literal: GFM/HTML/linkify local, PDF e transcrição, YAML, links YouTube explícitos, tabelas e blocos aprovados sem requisições.');
