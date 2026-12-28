// WebKit engine smoke, not an iPhone/iPad/device certification. No external traffic.
const {webkit,devices}=require('playwright');
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict'),zlib=require('node:zlib');
const root=path.resolve(__dirname,'..');
const marker='DOCUMENTO SINTETICO WEBKIT';
function compressedPDF(){
 const stream=zlib.deflateSync(Buffer.from('BT /F1 12 Tf 30 200 Td ('+marker+') Tj ET','ascii'));
 const objs=[
  '<< /Type /Catalog /Pages 2 0 R >>',
  '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
  '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 300] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>',
  '<< /Length '+stream.length+' /Filter /FlateDecode >>\nstream\n'+stream.toString('latin1')+'\nendstream',
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'];
 let pdf='%PDF-1.4\n',offsets=[0];
 for(let i=0;i<objs.length;i++){offsets.push(pdf.length);pdf+=(i+1)+' 0 obj\n'+objs[i]+'\nendobj\n'}
 const x=pdf.length;pdf+='xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+x+'\n%%EOF\n';
 return Buffer.from(pdf,'latin1');
}
(async()=>{
 const external=[],requests=[];let failNetwork=false;
 const server=http.createServer((req,res)=>{
  requests.push(req.url);
  const u=new URL(req.url,'http://localhost');
  if(failNetwork&&['/pdf-ia/','/pdf-ia/index.html'].includes(u.pathname)){res.writeHead(503);res.end('Falha de rede sintética');return}
  if(!u.pathname.startsWith('/pdf-ia/')){res.writeHead(404);res.end();return}
  const f=path.join(root,u.pathname.slice('/pdf-ia/'.length)||'index.html');
  if(!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);res.end();return}
  const types={'.html':'text/html','.js':'application/javascript','.png':'image/png','.webmanifest':'application/manifest+json','.gz':'application/gzip'};
  res.setHeader('content-type',types[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f));
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
 let b;try{
  b=await webkit.launch();
  const c=await b.newContext({...devices['iPhone 13'],viewport:{width:320,height:720},acceptDownloads:true});
  await c.route('**/*',route=>{if(!route.request().url().startsWith(url+'/')){external.push(route.request().url());return route.abort()}return route.continue()});
  const p=await c.newPage(),issues=[];p.on('pageerror',e=>issues.push(e.message));await p.goto(url+'/pdf-ia/');
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1),'PDF: reflow 320px');
  const capabilities=await p.evaluate(()=>({decompression:typeof DecompressionStream,compression:typeof CompressionStream,sw:'serviceWorker' in navigator,raw: (()=>{try{new DecompressionStream('deflate-raw');return true}catch(e){return false}})()}));
  console.log('WEBKIT_CAPABILITIES',JSON.stringify(capabilities));
  assert.equal(capabilities.decompression,'function');
  assert(capabilities.raw,'Deflate raw disponível');
  await p.waitForFunction(()=>navigator.serviceWorker.controller!==null,undefined,{timeout:20000});
  failNetwork=true;
  await p.goto(url+'/pdf-ia/?fallback=webkit');
  assert(await p.locator('h1').isVisible());assert.equal(await p.locator('#versaoApp').textContent(),'85');
  await p.locator('#file').setInputFiles({name:'webkit-sintetico.pdf',mimeType:'application/pdf',buffer:compressedPDF()});
  await p.locator('#btnConverter').click();await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelector('#results article'));
  const preview=p.locator('#results article pre');assert.equal(await preview.count(),1,await p.locator('#results').innerText());
  assert((await preview.innerText()).includes(marker));
  const download=p.waitForEvent('download');await p.locator('#results article').getByRole('button',{name:/Baixar/}).click();
  const dl=await download;assert.equal(dl.suggestedFilename(),'webkit-sintetico.txt');assert(fs.readFileSync(await dl.path(),'utf8').includes(marker));
  await p.locator('#file').setInputFiles({name:'webkit-segundo.pdf',mimeType:'application/pdf',buffer:compressedPDF()});
  await p.locator('#btnConverter').click();await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelectorAll('#results article pre').length===2);
  const zipWait=p.waitForEvent('download');await p.locator('#btnZip').click();const zip=await zipWait;
  const blob=fs.readFileSync(await zip.path());assert.equal(blob.readUInt32LE(0),0x04034b50);
  const zipEntries=await p.evaluate(async bytes=>ReadZip.listar(new Uint8Array(bytes)).map(e=>e.nome),Array.from(blob));
  assert.deepEqual(zipEntries,['webkit-sintetico.txt','webkit-segundo.txt']);
  await p.locator('#aba-yt').click();if(!(await p.locator('#ytCola').isVisible()))await p.locator('.yt-outras>summary').click();
  await p.locator('#ytCola').fill('WEBVTT\n\n00:00:00.000 --> 00:00:02.000\nTranscricao sintetica WebKit.\n');await p.locator('#ytUsarCola').click();await p.locator('#ytConverter').click();
  await p.locator('#ytResults article pre').waitFor();assert.match(await p.locator('#ytResults article pre').innerText(),/Transcricao sintetica WebKit/i);
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1),'Legendas: reflow 320px');
  assert.deepEqual(external,[]);assert.deepEqual(issues,[]);
  // A revogação de URL de objeto e o download local não devem transmitir os marcadores.
  assert(!JSON.stringify(requests).includes('webkit-sintetico.pdf'));
  assert(!JSON.stringify(requests).includes('DOCUMENTO'));
  console.log('WebKit simulado 320px: instalação SW, fallback HTTP 503, PDF FlateDecode, download/ZIP, transcrição VTT, reflow e zero rotas externas aprovados.');
 }finally{if(b)await b.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
