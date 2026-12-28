const {chromium} = require('playwright');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
(async()=>{
  const server=http.createServer((req,res)=>{
    const p=new URL(req.url,'http://localhost').pathname;
    if(!p.startsWith('/pdf-ia/')) {res.writeHead(200,{'content-type':'text/html'});res.end('<h1>App irmão</h1>');return}
    const f=path.join(root,p.slice('/pdf-ia/'.length)||'index.html');
    if(!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);res.end('ausente');return}
    res.setHeader('content-type',f.endsWith('.html')?'text/html':f.endsWith('.js')?'application/javascript':f.endsWith('.webmanifest')?'application/manifest+json':f.endsWith('.png')?'image/png':'application/octet-stream');
    res.end(fs.readFileSync(f));
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const url='http://127.0.0.1:'+server.address().port;
  let b;
  try{
    b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
    const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    const fixture=await c.newPage();
    await fixture.setContent('<h1>Documento de teste</h1><p>Texto original de ensaio sem informacao privada.</p>');
    const pdf=await fixture.pdf(); await fixture.close();
    const p=await c.newPage(); const errors=[]; p.on('pageerror',e=>errors.push(e.message));
    await p.goto(url+'/sibling/');await p.evaluate(()=>caches.open('outro-app-v1'));
    await p.goto(url+'/pdf-ia/');await p.evaluate(()=>navigator.serviceWorker.ready);
    await p.waitForFunction(()=>navigator.serviceWorker.controller!==null);
    assert((await p.evaluate(()=>caches.keys())).includes('outro-app-v1'));
    assert.equal(await p.locator('#versaoApp').textContent(),'20');
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    await c.setOffline(true);await p.goto(url+'/pdf-ia/?offline=1');
    assert.equal(await p.locator('#versaoApp').textContent(),'20');
    await p.locator('#file').setInputFiles({name:'teste.pdf',mimeType:'application/pdf',buffer:pdf});
    await p.locator('#btnConverter').click();await p.locator('#results article pre').first().waitFor();
    assert.match(await p.locator('#results').textContent(),/Documento de teste/);
    await p.locator('#aba-yt').click();
    await p.locator('#ytCola').fill('Uma transcricao de teste criada somente para verificacao offline.');
    await p.locator('#ytUsarCola').click();await p.locator('#ytConverter').click();
    await p.locator('#ytResults article').first().waitFor();
    assert.match(await p.locator('#ytResults').textContent(),/transcricao de teste/);
    assert.deepEqual(errors,[]);
    console.log('Chromium 390px: app irmão preservado, reabertura offline, PDF e transcrição sintéticos aprovados.');
  }finally{if(b)await b.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
