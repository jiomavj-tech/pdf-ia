// Online local-server privacy audit: entirely invented documents, no remote service.
const {chromium}=require('playwright');
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const marker='MarcadorPrivacidadeFicticioQWX';
const name='arquivo-privacidade-ficticio-QWX.pdf';
const speech='TranscricaoPrivacidadeFicticiaZRT';
const permits=new Set(['/pdf-ia/','/pdf-ia/index.html','/pdf-ia/sw.js','/pdf-ia/manifest.webmanifest','/pdf-ia/icone-192.png','/pdf-ia/icone-512.png','/pdf-ia/icone-mascara.png','/favicon.ico']);
(async()=>{
 const requests=[],attempts=[];
 const server=http.createServer((req,res)=>{
   requests.push({method:req.method,url:req.url,payloadLength:Number(req.headers['content-length']||0)});
   const u=new URL(req.url,'http://localhost');
   if(!permits.has(u.pathname)){res.writeHead(404);res.end('não permitido');return}
   if(u.pathname==='/favicon.ico'){res.writeHead(404);res.end();return}
   const f=path.join(root,u.pathname.slice('/pdf-ia/'.length)||'index.html');
   res.setHeader('content-type',f.endsWith('.html')?'text/html':f.endsWith('.js')?'application/javascript':f.endsWith('.png')?'image/png':'application/manifest+json');
   res.end(fs.readFileSync(f));
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
 let b;try{
   b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
   const c=await b.newContext({viewport:{width:320,height:720},isMobile:true,hasTouch:true});
   // Block any unintended external route; never use actual user data or service.
   c.on('request',r=>attempts.push({url:r.url(),method:r.method(),body:r.postData()}));
   await c.route('**/*',route=>route.request().url().startsWith(url+'/')?route.continue():route.abort());
   const fixture=await c.newPage();await fixture.setContent('<h1>'+marker+'</h1><p>Documento inventado para teste.</p>');
   const pdf=await fixture.pdf();await fixture.close();
   const p=await c.newPage();let downloads=0;p.on('download',()=>downloads++);p.on('dialog',d=>d.type()==='beforeunload'?d.accept():d.dismiss());await p.goto(url+'/pdf-ia/');
   await p.evaluate(()=>navigator.serviceWorker.ready);
   await p.waitForFunction(()=>navigator.serviceWorker.controller!==null);
   assert.equal(await p.locator('#versaoApp').textContent(),'81');
   assert.match(await p.locator('footer>p').first().textContent(),/não faz upload.*antes de fechar ou atualizar/);
   const disclosure=p.locator('#limitesPrivacidade>summary');assert((await disclosure.boundingBox()).height>=44);
   await disclosure.focus();await p.keyboard.press('Enter');
   assert(await p.locator('#limitesPrivacidade').evaluate(e=>e.open));
   assert.match(await p.locator('#limitesPrivacidade').textContent(),/buscar o app e suas atualizações/);
   assert.match(await p.locator('#limitesPrivacidade').textContent(),/Não é um verificador de anonimização/);
   const diag=p.locator('#diagLocalBtn'),lista=p.locator('#diagLocalLista'),ds=p.locator('#diagLocalStatus');
   assert((await diag.boundingBox()).height>=44);
   const checkDiag=async()=>{await diag.click();await p.waitForFunction(()=>document.querySelector('#diagLocalStatus').textContent.includes('Diagnóstico concluído'));return lista.textContent()};
   let d=await checkDiag();assert.match(d,/PDF comprimido: API de descompressão disponível/);assert.match(d,/Página desta versão encontrada/);assert.match(d,/não é um teste de modo avião/);assert.match(d,/0 de 6 recursos/);
   await p.evaluate(()=>{window.__caps=['DecompressionStream','CompressionStream','Worker','WebAssembly'].map(n=>[n,Object.getOwnPropertyDescriptor(window,n)]);for(const [n] of window.__caps)Object.defineProperty(window,n,{configurable:true,value:undefined});window.__cacheMatch=caches.match;caches.match=()=>Promise.reject(Error('indisponível'));});
   d=await checkDiag();assert.match(d,/API de descompressão não disponível/);assert.match(d,/ZIP válido sem compactar/);assert.match(d,/APIs básicas do OCR indisponíveis/);assert.match(d,/Cache local: Não confirmado/);
   await p.evaluate(()=>{for(const [n,desc] of window.__caps){if(desc)Object.defineProperty(window,n,desc);else delete window[n];}window.__diagConsultas=[];caches.match=async (url,opts)=>{window.__diagConsultas.push([new URL(url).pathname,opts.cacheName]);return url.endsWith('index.html')?new Response('<html>versão errada</html>',{headers:{'content-type':'text/html'}}):url.endsWith('worker.min.js')?new Response('fixture'):undefined};});
   d=await checkDiag();assert.match(d,/não foram confirmados juntos/);assert.match(d,/1 de 6 recursos conhecidos/);
   const calls=await p.evaluate(()=>window.__diagConsultas);assert.equal(calls.length,7);assert.deepEqual(calls[0],['/pdf-ia/index.html','pdf-ia-v81']);assert(calls.slice(1).every(([url,cache])=>url.startsWith('/pdf-ia/ocr/')&&cache==='pdf-ia-ocr-r1'));
   await p.evaluate(()=>{caches.match=async()=>undefined;Object.defineProperty(navigator,'clipboard',{configurable:true,value:undefined});});
   d=await checkDiag();assert.match(d,/não foram confirmados juntos/);assert.match(d,/0 de 6 recursos/);assert.match(d,/API moderna de cópia não disponível/);
   await p.evaluate(()=>{caches.match=window.__cacheMatch;delete window.__diagConsultas;delete navigator.clipboard;window.__cachesDesc=Object.getOwnPropertyDescriptor(window,'caches');Object.defineProperty(window,'caches',{configurable:true,value:undefined});});
   d=await checkDiag();assert.match(d,/Cache do app não disponível neste contexto/);
   await p.evaluate(()=>{if(window.__cachesDesc)Object.defineProperty(window,'caches',window.__cachesDesc);else delete window.caches;});
   d=await checkDiag();assert.match(d,/Página desta versão encontrada/);

   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
   await p.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
   const issues=await p.evaluate(async()=>{const a=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}});return a.violations.map(v=>v.id);});
   assert.deepEqual(issues,[]);
   await p.evaluate(()=>{
     window.__shares=[];window.__shareMode='ok';
     Object.defineProperty(navigator,'canShare',{configurable:true,value:d=>window.__shareMode!=='unsupported'&&d.files.length===1});
     Object.defineProperty(navigator,'share',{configurable:true,value:async d=>{
       window.__shares.push({keys:Object.keys(d),nome:d.files[0].name,tipo:d.files[0].type,body:await d.files[0].text()});
       if(window.__shareMode==='cancel')throw new DOMException('cancel','AbortError');
       if(window.__shareMode==='error')throw Error('erro sintético');
     }});
   });
   await p.locator('#file').setInputFiles({name,mimeType:'application/pdf',buffer:pdf});
   await p.locator('#btnConverter').click();await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelector('#results article pre'));
   assert((await p.locator('#results pre').textContent()).includes(marker));
   const dl=p.waitForEvent('download');await p.locator('#results article').getByRole('button',{name:/Baixar/}).click();const f=await dl;
   assert(fs.readFileSync(await f.path(),'utf8').includes(marker));
   const shar=p.locator('#results article').getByRole('button',{name:'Compartilhar arquivo'});
   assert(await shar.isVisible());assert.equal(await p.evaluate(()=>window.__shares.length),0);
   const body=fs.readFileSync(await f.path(),'utf8');await shar.click();
   await p.waitForFunction(()=>window.__shares.length===1);
   assert.deepEqual(await p.evaluate(()=>window.__shares[0]),{keys:['files'],nome:f.suggestedFilename(),tipo:'text/plain;charset=utf-8',body});
   await p.waitForFunction(()=>document.querySelector('#avisos').textContent.includes('não confirma entrega'));
   await p.evaluate(()=>window.__shareMode='cancel');await shar.click();
   await p.waitForFunction(()=>document.querySelector('#avisos').textContent.includes('Compartilhamento cancelado'));
   assert.equal(await p.evaluate(()=>window.__shares.length),2);
   await p.evaluate(()=>window.__shareMode='unsupported');await shar.click();
   await p.waitForFunction(()=>document.querySelector('#avisos').textContent.includes('Compartilhamento de arquivo indisponível'));
   assert.equal(await p.evaluate(()=>window.__shares.length),2);
   await p.evaluate(()=>window.__shareMode='error');await shar.click();
   await p.waitForFunction(()=>document.querySelector('#avisos').textContent.includes('Compartilhamento não concluído'));
   assert.equal(await p.evaluate(()=>window.__shares.length),3);assert.equal(downloads,1);
   assert.equal(await p.locator('#results pre').textContent(),body);
   // A synchronous legacy exception must neither keep a hidden textarea nor claim success.
   await p.evaluate(()=>{Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:()=>{throw Error('síncrona')}}});document.execCommand=()=>{throw Error('legada')};});
   await p.locator('#results article').getByRole('button',{name:'Copiar texto'}).click();
   await p.waitForFunction(()=>window.getSelection().toString().includes('MarcadorPrivacidadeFicticioQWX'));
   assert.equal(await p.evaluate(()=>Array.from(document.querySelectorAll('body>textarea')).length),0);
   assert.equal(await p.evaluate(()=>window.getSelection().getRangeAt(0).cloneContents().textContent),body);
   await p.evaluate(()=>{delete navigator.clipboard;delete document.execCommand;window.getSelection().removeAllRanges();window.__shareMode='ok';});

   await p.locator('#aba-yt').click();if(!(await p.locator('#ytCola').isVisible()))await p.locator('.yt-outras>summary').click();
   await p.locator('input[name=ytFmt][value=md]').check();
   await p.locator('#ytCola').fill(speech+' e texto inventado somente para auditoria.');
   await p.locator('#ytUsarCola').click();await p.locator('#ytConverter').click();await p.locator('#ytResults article pre').waitFor();
   assert((await p.locator('#ytResults pre').textContent()).toLowerCase().includes(speech.toLowerCase()));
   const ytShare=p.locator('#ytResults article').getByRole('button',{name:'Compartilhar arquivo'});
   assert(await ytShare.isVisible());assert.equal(await p.evaluate(()=>window.__shares.length),3);
   await ytShare.click();await p.waitForFunction(()=>window.__shares.length===4);
   assert.equal(await p.evaluate(()=>window.__shares[3].body),await p.locator('#ytResults pre').textContent());
   assert.equal(await p.evaluate(()=>window.__shares[3].tipo),'text/markdown;charset=utf-8');assert.match(await p.evaluate(()=>window.__shares[3].nome),/\.md$/);assert.equal(downloads,1);
   await p.evaluate(()=>{delete navigator.share;delete navigator.canShare;delete window.__shares;});
   await p.locator('#ytCola').fill('Rascunho fictício a preservar.');
   const antesDemo=await p.evaluate(()=>({pdf:document.querySelector('#results pre').textContent,yt:document.querySelector('#ytResults pre').textContent,fila:document.querySelector('#filaLista').textContent,lista:document.querySelector('#ytLista').textContent,cola:document.querySelector('#ytCola').value,local:{...localStorage}}));
   await p.locator('#demoLocal summary').click();await p.locator('#demoFormato').selectOption('md');await p.locator('#demoPdf').click();
   await p.waitForFunction(()=>document.querySelector('#demoEstado').textContent.includes('DEMO PDF'));
   assert.match(await p.locator('#demoPreview').textContent(),/Caderno de estudo/);
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
   const demoAxe=await p.evaluate(async()=>{const a=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}});return a.violations.map(v=>v.id);});assert.deepEqual(demoAxe,[]);
   await p.locator('#demoLimpar').click();assert(await p.locator('#demoPreview').isHidden());
   const depoisDemo=await p.evaluate(()=>({pdf:document.querySelector('#results pre').textContent,yt:document.querySelector('#ytResults pre').textContent,fila:document.querySelector('#filaLista').textContent,lista:document.querySelector('#ytLista').textContent,cola:document.querySelector('#ytCola').value,local:{...localStorage}}));
   assert.deepEqual(depoisDemo,antesDemo);
   await p.locator('#demoLocal summary').click();


   const snapshots=await p.evaluate(async()=>{
     const cacheNames=await caches.keys(),cached=[];
     for(const n of cacheNames){for(const r of await(await caches.open(n)).keys())cached.push(r.url);}
     return {local:{...localStorage},session:{...sessionStorage},cached};
   });
   const serialized=JSON.stringify(snapshots).toLowerCase();
   for(const secret of [marker,name,speech])assert(!serialized.includes(secret.toLowerCase()));
   assert(snapshots.cached.every(u=>{const a=new URL(u);return a.origin===url&&permits.has(a.pathname);}));
   await p.reload();await p.waitForFunction(()=>navigator.serviceWorker.controller!==null);
   assert.equal(await p.locator('#results article').count(),0);
   assert.equal(await p.locator('#ytResults article').count(),0);
   const all=JSON.stringify({requests,attempts}).toLowerCase();
   for(const secret of [marker,name,speech])assert(!all.includes(secret.toLowerCase()));
   assert(requests.length>0);
   assert(requests.every(r=>r.method==='GET'&&r.payloadLength===0&&permits.has(new URL(r.url,url).pathname)));
   assert(attempts.every(r=>r.url.startsWith(url+'/')&&r.method==='GET'&&!r.body&&permits.has(new URL(r.url).pathname)),JSON.stringify(attempts));
   console.log('Compartilhamento stub: PDF TXT e legenda Markdown, arquivos integrais, só clique, cancelamento/falha/incompatibilidade sem download adicional, exceção de cópia sem textarea residual.');
   console.log('Diagnóstico local: APIs presentes/ausentes, cache real/vazio/incorreto/recusado, somente 7 caminhos permitidos, sem rede adicional.');
   console.log('Privacidade online: somente GET dos recursos estáticos permitidos; zero transmissão de arquivos/texto, OCR/repetidor desligados, cache e storage sem marcadores, download local e recarga sem fila. Rodapé 320px teclado/axe aprovado.');
 }finally{if(b)await b.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
