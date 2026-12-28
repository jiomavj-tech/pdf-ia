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
   const p=await c.newPage();p.on('dialog',d=>d.type()==='beforeunload'?d.accept():d.dismiss());await p.goto(url+'/pdf-ia/');
   await p.evaluate(()=>navigator.serviceWorker.ready);
   await p.waitForFunction(()=>navigator.serviceWorker.controller!==null);
   assert.equal(await p.locator('#versaoApp').textContent(),'77');
   assert.match(await p.locator('footer>p').first().textContent(),/não faz upload.*antes de fechar ou atualizar/);
   const disclosure=p.locator('#limitesPrivacidade>summary');assert((await disclosure.boundingBox()).height>=44);
   await disclosure.focus();await p.keyboard.press('Enter');
   assert(await p.locator('#limitesPrivacidade').evaluate(e=>e.open));
   assert.match(await p.locator('#limitesPrivacidade').textContent(),/buscar o app e suas atualizações/);
   assert.match(await p.locator('#limitesPrivacidade').textContent(),/Não é um verificador de anonimização/);
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
   await p.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
   const issues=await p.evaluate(async()=>{const a=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}});return a.violations.map(v=>v.id);});
   assert.deepEqual(issues,[]);
   await p.locator('#file').setInputFiles({name,mimeType:'application/pdf',buffer:pdf});
   await p.locator('#btnConverter').click();await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelector('#results article pre'));
   assert((await p.locator('#results pre').textContent()).includes(marker));
   const dl=p.waitForEvent('download');await p.locator('#results article').getByRole('button',{name:/Baixar/}).click();const f=await dl;
   assert(fs.readFileSync(await f.path(),'utf8').includes(marker));
   await p.locator('#aba-yt').click();if(!(await p.locator('#ytCola').isVisible()))await p.locator('.yt-outras>summary').click();
   await p.locator('#ytCola').fill(speech+' e texto inventado somente para auditoria.');
   await p.locator('#ytUsarCola').click();await p.locator('#ytConverter').click();await p.locator('#ytResults article pre').waitFor();
   assert((await p.locator('#ytResults pre').textContent()).toLowerCase().includes(speech.toLowerCase()));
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
   console.log('Privacidade online: somente GET dos recursos estáticos permitidos; zero transmissão de arquivos/texto, OCR/repetidor desligados, cache e storage sem marcadores, download local e recarga sem fila. Rodapé 320px teclado/axe aprovado.');
 }finally{if(b)await b.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
