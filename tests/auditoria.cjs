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
   console.log('AXE_BASELINE',JSON.stringify(audit));console.log('TECLADO',JSON.stringify({right,end,home}));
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
   await p.locator('#filaLimpar').click();assert.equal(await p.locator('#results article').count(),0);
   console.log('PERF_BASELINE',JSON.stringify({pages:120,ms:took,pdfBytes:pdf.length,textChars:completo.length,previewChars:pre.length}));
 }finally{if(b)await b.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
