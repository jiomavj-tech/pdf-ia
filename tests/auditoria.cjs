const {chromium}=require('playwright');
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
(async()=>{
 const server=http.createServer((req,res)=>{
   const local=new URL(req.url,'http://localhost').pathname;
   if(!local.startsWith('/pdf-ia/')){res.writeHead(404);res.end();return}
   const f=path.join(root,local.slice('/pdf-ia/'.length)||'index.html');
   if(!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);res.end();return}
   res.setHeader('content-type',f.endsWith('.html')?'text/html':f.endsWith('.js')?'application/javascript':f.endsWith('.png')?'image/png':f.endsWith('.webmanifest')?'application/manifest+json':'application/octet-stream');
   res.end(fs.readFileSync(f));
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
 let b;try{
   b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
   const c=await b.newContext({viewport:{width:390,height:844}});
   const p=await c.newPage();await p.goto(url+'/pdf-ia/');
   await p.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
   const audit=[];
   for(const tab of ['pdf','yt','pro']){
     await p.locator('#aba-'+tab).click();
     const violations=await p.evaluate(async()=>{const a=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}});return a.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}));});
     audit.push({tab,violations});
   }
   await p.locator('#aba-pdf').focus();await p.keyboard.press('ArrowRight');
   const right=await p.evaluate(()=>({foco:document.activeElement.id,selected:document.querySelector('[role=tab][aria-selected=true]').id}));
   assert.equal(right.selected,'aba-yt');
   await p.keyboard.press('End');
   const end=await p.evaluate(()=>document.activeElement.id);
   await p.keyboard.press('Home');
   const home=await p.evaluate(()=>document.activeElement.id);
   console.log('AXE_DESKTOP',JSON.stringify(audit.map(a=>({tab:a.tab,violations:a.violations}))));
   console.log('TECLADO',JSON.stringify({right,end,home}));assert.equal(end,'aba-pro');assert.equal(home,'aba-pdf');
   assert(audit.every(a=>!a.violations.length),'axe desktop sem violações');
   const mobile=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,userAgent:'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/134.0 Mobile Safari/537.36'});
   const mp=await mobile.newPage();await mp.goto(url+'/pdf-ia/');await mp.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
   for(const tab of ['pdf','yt','pro']){
     await mp.locator('#aba-'+tab).click();
     const violations=await mp.evaluate(async()=>{const a=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}});return a.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)}));});
     console.log('AXE_MOBILE',tab,JSON.stringify(violations));assert.deepEqual(violations,[]);
   }
   await mobile.close();
   await p.locator('#aba-pdf').click();
   const fixture=await c.newPage();await fixture.setContent(Array.from({length:120},(_,i)=>'<section style="break-after:page"><h1>Página teste '+(i+1)+'</h1><p>'+('Conteúdo sintético de desempenho e validação da leitura. '.repeat(30))+'</p></section>').join(''));
   const pdf=await fixture.pdf();await fixture.close();
   await p.evaluate(()=>navigator.serviceWorker.ready);await p.waitForFunction(()=>navigator.serviceWorker.controller!==null);await c.setOffline(true);
   let inicio=Date.now();await p.locator('#file').setInputFiles({name:'extenso.pdf',mimeType:'application/pdf',buffer:pdf});
   await p.locator('#btnConverter').click();await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelector('#results article pre'));
   const took=Date.now()-inicio,info=await p.locator('#results .meta').textContent();
   const pre=await p.locator('#results pre').textContent();
   assert.match(info,/120 de 120 páginas/);
   assert(pre.length<3100,'preview limitada');
   await p.locator('#results button').filter({hasText:'Ver o texto inteiro'}).click();
   const completo=await p.locator('#results pre').textContent();assert.match(completo,/Página teste 120/);
   await p.getByRole('button',{name:'Recolher texto'}).click();
   assert.equal((await p.locator('#results pre').textContent()).length,pre.length);
   assert.equal(await p.evaluate(()=>document.activeElement.textContent),'Ver o texto inteiro ('+completo.length.toLocaleString('pt-BR')+' caracteres)');
   await p.locator('#results .busca-resultado summary').click();
   const busca=p.locator('#results').getByRole('searchbox',{name:'Palavra ou frase'});
   await busca.fill('pagina teste 120');await busca.press('Enter');
   await p.waitForFunction(()=>document.querySelector('#results .busca-status').textContent.includes('Ocorrência 1 de 1'));
   assert.match(await p.locator('#results .busca-trecho mark').textContent(),/Página teste 120/);
   assert.equal((await p.locator('#results pre').textContent()).length,pre.length);
   const axeResult=await p.evaluate(async()=>{const a=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}});return a.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)}));});
   console.log('AXE_RESULT',JSON.stringify(axeResult));assert.deepEqual(axeResult,[]);
   await p.locator('#filaLimpar').click();assert.equal(await p.locator('#results article').count(),0);
   console.log('PERF',JSON.stringify({pages:120,ms:took,pdfBytes:pdf.length,textChars:completo.length,previewChars:pre.length}));
   await p.locator('#aba-yt').click();if(!(await p.locator('#ytCola').isVisible()))await p.locator('.yt-outras > summary').click();await p.locator('#ytCola').fill('Texto literal <img src=x onerror=alert(1)> para verificar a prévia.');
   await p.locator('#ytUsarCola').click();await p.locator('#ytConverter').click();
   await p.locator('#ytResults article pre').waitFor();
   assert.match(await p.locator('#ytResults article pre').textContent(),/<img src=x onerror=alert\(1\)>/);
   assert.equal(await p.locator('#ytResults img').count(),0);
   await p.locator('#ytResults .busca-resultado summary').click();
   const buscaMarkup=p.locator('#ytResults').getByRole('searchbox',{name:'Palavra ou frase'});
   const literalMarkup='<img src=x onerror=alert(1)>';
   const totalMarkup=(await p.locator('#ytResults pre').textContent()).split(literalMarkup).length-1;
   assert(totalMarkup>=1); // o título automático também pode repetir o trecho original
   await buscaMarkup.fill(literalMarkup);await buscaMarkup.press('Enter');
   await p.waitForFunction(n=>document.querySelector('#ytResults .busca-status').textContent.includes('Ocorrência 1 de '+n+'.'),totalMarkup);
   assert.equal(await p.locator('#ytResults .busca-trecho mark').textContent(),'<img src=x onerror=alert(1)>');
   assert.equal(await p.locator('#ytResults img').count(),0);
   console.log('Markup de entrada permanece texto literal; nenhum elemento executado.');
   await p.locator('#ytLimparLote').click();
   await p.setViewportSize({width:320,height:720});
   await p.locator('#aba-pro').click();await p.locator('#proRepetidor').fill('https://repetidor.invalid/?url={url}');await p.locator('#proGuardar').click();
   await p.evaluate(()=>{window.fetch=(_u,o)=>new Promise((_,reject)=>o.signal.addEventListener('abort',()=>reject(Error('aborted')),{once:true}));});
   await p.locator('#aba-yt').click();if(!(await p.locator('#ytUrl2').isVisible()))await p.locator('.yt-outras > summary').click();
   await p.locator('#ytUrl2').fill('https://youtu.be/abcdefghijk');await p.locator('#ytAdd').click();
   await p.getByRole('button',{name:'Buscar pelo repetidor',exact:true}).click();
   await p.locator('#ytCancelar').waitFor();
   const netAudit=await p.evaluate(async()=>{const a=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}});return a.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)}));});
   console.log('AXE_REPETIDOR',JSON.stringify(netAudit));assert.deepEqual(netAudit,[]);
   assert((await p.locator('#ytCancelar').boundingBox()).height>=44);
   await p.locator('#ytCancelar').focus();await p.keyboard.press('Enter');await p.waitForFunction(()=>document.querySelector('#ytProgress').hidden);
   assert.equal(await p.locator('#ytLista textarea').inputValue(),'');
   await p.locator('#aba-pro').click();await p.locator('#proApagar').click();
   await p.locator('#aba-yt').click();await p.locator('#ytLimparLote').click();
   if(!(await p.locator('#ytUrl2').isVisible()))await p.locator('.yt-outras > summary').click();
   await p.locator('#ytUrl2').fill('https://youtu.be/abcdefghijk');await p.locator('#ytAdd').click();
   await p.evaluate(()=>{LegendasEntrada.admitir=()=>{throw Error('Limite sintético para auditoria');};});
   const dr=p.locator('#ytLista textarea');await dr.fill('Rascunho sintético editável.');await dr.press('Tab');
   assert.equal(await dr.getAttribute('aria-invalid'),'true');assert.equal(await dr.inputValue(),'Rascunho sintético editável.');
   const erro=await dr.getAttribute('aria-describedby');assert.match(await p.locator('#'+erro).textContent(),/rascunho continua/);
   const draftAudit=await p.evaluate(async()=>{const a=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}});return a.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)}));});
   console.log('AXE_RASCUNHO',JSON.stringify(draftAudit));assert.deepEqual(draftAudit,[]);
   assert((await p.getByRole('button',{name:'Usar transcrição de abcdefghijk'}).boundingBox()).height>=44);
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
   // A near-match overlap formerly quadratic in a modest 32k-character caption.
   const overlapPerf=await p.evaluate(()=>{
     const n=8000,ant='a '.repeat(n-1)+'b',novas='a '.repeat(n).trim();
     const falas=[{ini:0,fim:10,texto:ant,tempoConfirmado:true},{ini:5,fim:15,texto:novas,tempoConfirmado:true}];
     const t=performance.now(),r=LimparFala.processar(falas,{ehProtegida:()=>false,muletas:0,cta:false,sobreposicao:'temporal',fiel:true});
     return {ms:Math.round(performance.now()-t),inputChars:ant.length+novas.length,outChars:r.paragrafos.map(p=>p.texto).join(' ').length};
   });
   assert.equal(overlapPerf.inputChars,31998);assert.equal(overlapPerf.outChars,31999);
   console.log('OVERLAP_PERF_BROWSER',JSON.stringify(overlapPerf));


 }finally{if(b)await b.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
