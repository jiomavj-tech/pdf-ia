// Public presentation/manifest continuity and synthetic review screenshots.
// No account, network to third-party, store submission, or device certification.
const {chromium}=require('playwright');
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),manifest=JSON.parse(fs.readFileSync(path.join(root,'manifest.webmanifest'),'utf8'));
const oficial='https://jiomavj-tech.github.io/pdf-ia/';
function pngDim(file){
 const b=fs.readFileSync(path.join(root,file));assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
 return [b.readUInt32BE(16),b.readUInt32BE(20)];
}
assert.equal(manifest.start_url,'./');assert.equal(manifest.scope,'./');assert.equal(manifest.display,'standalone');
assert.equal(manifest.id,'/pdf-ia/');assert.equal(new URL(manifest.id,new URL(oficial).origin).href,new URL(manifest.start_url,oficial+'manifest.webmanifest').href);
for(const icon of manifest.icons){const [w,h]=pngDim(icon.src);assert.equal(icon.sizes,w+'x'+h);}
assert.match(fs.readFileSync(path.join(root,'sitemap.xml'),'utf8'),/<loc>https:\/\/jiomavj-tech\.github\.io\/pdf-ia\/<\/loc>/);
(async()=>{
 let legado=true;
 const server=http.createServer((req,res)=>{
  const p=new URL(req.url,'http://localhost').pathname;
  if(!p.startsWith('/pdf-ia/')){res.writeHead(404);res.end();return}
  const f=path.join(root,p.slice('/pdf-ia/'.length)||'index.html');
  if(!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);res.end();return}
  res.setHeader('cache-control','no-store');
  if(f.endsWith('manifest.webmanifest')){
   res.setHeader('content-type','application/manifest+json');
   const m={...manifest};if(legado)delete m.id;res.end(JSON.stringify(m));return;
  }
  res.setHeader('content-type',f.endsWith('.html')?'text/html':f.endsWith('.js')?'application/javascript':f.endsWith('.png')?'image/png':'application/octet-stream');
  res.end(fs.readFileSync(f));
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/pdf-ia/';
 let b;try{
  b=await chromium.launch({args:['--no-sandbox','--enable-features=WebAppEnableManifestId']});
  async function contexto(viewport,isMobile=false){
   const c=await b.newContext({viewport,isMobile,hasTouch:isMobile,serviceWorkers:'block'});
   await c.route('**/*',route=>route.request().url().startsWith(url)?route.continue():route.abort());return c;
  }
  async function identidade(c){
   const p=await c.newPage();await p.goto(url);
   const cdp=await c.newCDPSession(p),m=await cdp.send('Page.getAppManifest'),id=await cdp.send('Page.getAppId');
   return {p,manifest:m.manifest,id,errors:m.errors};
  }
  const c0=await contexto({width:390,height:844},true),a=await identidade(c0);
  console.log('PWA_LEGADO',JSON.stringify({id:a.id,manifest:a.manifest,errors:a.errors}));
  assert.equal(a.id.appId||a.manifest.id,url);assert.equal(a.manifest.startUrl,url);assert.equal(a.manifest.scope,url);
  await c0.close();legado=false;
  const c=await contexto({width:390,height:844},true),z=await identidade(c),p=z.p;
  console.log('PWA_NOVO',JSON.stringify({id:z.id,manifest:z.manifest,errors:z.errors}));
  assert.equal(z.id.appId||z.manifest.id,a.id.appId||a.manifest.id);assert.equal(z.manifest.startUrl,a.manifest.startUrl);assert.equal(z.manifest.scope,a.manifest.scope);assert.equal(z.manifest.id,url);
  console.log('PWA_ID_CONTINUA',JSON.stringify({legado:a.id.appId||a.manifest.id,novo:z.id.appId||z.manifest.id,recomendado:a.id.recommendedId,scope:z.manifest.scope,startUrl:z.manifest.startUrl}));
  const meta=async prop=>p.locator('meta[property="'+prop+'"]').getAttribute('content');
  assert.equal(await p.locator('link[rel=canonical]').getAttribute('href'),oficial);
  assert.equal(await meta('og:url'),oficial);assert.equal(await meta('og:image'),oficial+'icone-512.png');
  assert.equal(await meta('og:image:width'),'512');assert.equal(await meta('og:image:height'),'512');assert.match(await meta('og:description'),/sem upload dos documentos/);
  assert.equal(await p.locator('meta[name="twitter:image"]').getAttribute('content'),oficial+'icone-512.png');
  fs.mkdirSync(path.join(root,'artifacts-publicacao'),{recursive:true});
  const out=n=>path.join(root,'artifacts-publicacao',n+'.png');
  await p.screenshot({path:out('mobile-inicio'),animations:'disabled'});
  await p.locator('#demoLocal summary').click();await p.locator('#demoPdf').click();await p.locator('#demoPreview').waitFor();
  assert.match(await p.locator('#demoPreview').textContent(),/Caderno de estudo/);
  await p.locator('#demoLocal').screenshot({path:out('mobile-demo-pdf'),animations:'disabled'});
  await p.locator('#demoFormato').selectOption('md');await p.locator('#demoVtt').click();
  await p.waitForFunction(()=>document.querySelector('#demoEstado').textContent.includes('DEMO VTT'));
  await p.locator('#demoLocal').screenshot({path:out('mobile-demo-legenda'),animations:'disabled'});
  await c.close();
  const d=await contexto({width:1280,height:800}),dp=await d.newPage();await dp.goto(url);
  await dp.locator('#demoLocal summary').click();await dp.locator('#demoPdf').click();await dp.locator('#demoPreview').waitFor();
  await dp.screenshot({path:out('desktop-demo'),animations:'disabled'});
  for(const f of ['mobile-inicio','mobile-demo-pdf','mobile-demo-legenda','desktop-demo'])assert(fs.statSync(out(f)).size>1000);
  console.log('Metadados, ícones, identidade PWA computada inalterada; 4 screenshots sintéticos de revisão.');
 }finally{if(b)await b.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
