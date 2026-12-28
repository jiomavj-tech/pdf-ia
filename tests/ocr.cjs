const {chromium}=require('playwright');
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
function scanPDF(jpeg,mixed,copies=1,config={}){
  const native=typeof mixed==='string'?mixed:mixed?'PROTOCOLO 123':'';
  const imagem=config.small?'q 100 0 0 50 35 100 cm /Im0 Do Q':
    'q 450 0 0 225 35 100 cm /Im0 Do Q';
  const stream=Buffer.from(imagem+'\n'+(config.vector?'0 g 35 100 450 225 re f\n':'')+(native?'BT /F1 '+(typeof mixed==='string'?'12':'16')+' Tf 40 365 Td ('+native+') Tj ET\n':''));
  const objects=[
    Buffer.from('<< /Type /Catalog /Pages 2 0 R >>'),
    Buffer.from('<< /Type /Pages /Kids [3 0 R'+(copies===2?' 7 0 R':'')+'] /Count '+copies+' >>'),
    Buffer.from('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 520 420] /Resources << /XObject << /Im0 5 0 R >> /Font << /F1 6 0 R >> >> /Contents 4 0 R >>'),
    Buffer.concat([Buffer.from('<< /Length '+stream.length+' >>\nstream\n'),stream,Buffer.from('endstream')]),
    Buffer.concat([Buffer.from('<< /Type /XObject /Subtype /Image /Width 1200 /Height 600 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpeg.length+' >>\nstream\n'),jpeg,Buffer.from('\nendstream')]),
    Buffer.from('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>')
  ];
  if(copies===2)objects.push(Buffer.from('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 520 420] /Resources << /XObject << /Im0 5 0 R >> /Font << /F1 6 0 R >> >> /Contents 4 0 R >>'));
  let chunks=[Buffer.from('%PDF-1.4\n')],offset=chunks[0].length,locations=[0];
  for(let i=0;i<objects.length;i++){
    locations.push(offset);const obj=Buffer.concat([Buffer.from((i+1)+' 0 obj\n'),objects[i],Buffer.from('\nendobj\n')]);
    chunks.push(obj);offset+=obj.length;
  }
  chunks.push(Buffer.from('xref\n0 '+locations.length+'\n0000000000 65535 f \n'+locations.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+locations.length+' /Root 1 0 R >>\nstartxref\n'+offset+'\n%%EOF\n'));
  return Buffer.concat(chunks);
}
(async()=>{
 const requests=[];let servidorOffline=false,ocrInvalido=false;
 const server=http.createServer((req,res)=>{
   requests.push({method:req.method,url:req.url,offline:servidorOffline});
   if(servidorOffline){res.writeHead(503);res.end('offline');return;}
   const p=new URL(req.url,'http://localhost').pathname;
   if(ocrInvalido&&p==='/pdf-ia/ocr/tesseract.min.js'){res.writeHead(200,{'content-type':'text/html'});res.end('<html>recurso fictício inválido</html>');return;}
   if(!p.startsWith('/pdf-ia/')){res.writeHead(404);res.end();return;}
   const f=path.join(root,p.slice('/pdf-ia/'.length)||'index.html');
   if(!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);res.end();return}
   res.setHeader('content-type',f.endsWith('.html')?'text/html':f.endsWith('.js')?'application/javascript':f.endsWith('.webmanifest')?'application/manifest+json':'application/octet-stream');
   res.end(fs.readFileSync(f));
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
 let b;try{
   b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
   const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
   const externos=[];
   await c.route('**/*',route=>{const u=route.request().url();if(!u.startsWith(url)&&!u.startsWith('blob:')&&!u.startsWith('data:')){externos.push(u);return route.abort()}return route.continue()});
   const p=await c.newPage();p.on('dialog',d=>d.type()==='beforeunload'?d.accept():d.dismiss());await p.goto(url+'/pdf-ia/');await p.evaluate(()=>navigator.serviceWorker.ready);
   await p.waitForFunction(()=>navigator.serviceWorker.controller!==null);
   const b64=await p.evaluate(()=>{
      const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=600;
      const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,1200,600);ctx.fillStyle='black';ctx.font='48px Arial';
      ctx.fillText('Documento de teste digitalizado',70,125);
      ctx.fillText('Reconhecimento de texto local',70,220);
      ctx.fillText('Material fictício sem dados pessoais',70,315);
      return canvas.toDataURL('image/jpeg',0.98).split(',')[1];
   });
   const jpeg=Buffer.from(b64,'base64'), pure=scanPDF(jpeg,false), mixed=scanPDF(jpeg,true);
   assert(!requests.some(r=>r.url.includes('/ocr/')),'OCR must be lazy');
   async function convert(buffer,name){
     await p.locator('#file').setInputFiles({name,mimeType:'application/pdf',buffer});
     await p.locator('#optOcr').check();
     await p.locator('#btnConverter').click();
     await p.locator('#results article pre').first().waitFor({timeout:120000});
     const text=await p.locator('#results').textContent();
     console.log('OCR resultado:',text.slice(0,480));
     assert.match(text,/Documento de teste digitalizado/i);
     assert.match(text,/Reconhecimento de texto local/i);
     assert.match(text,/página\(s\) sem texto foram lidas por OCR/);
     const preview=await p.locator('#results article pre').textContent();
     assert.match(preview,/\[NOTA DO PDF → IA/);
     assert.match(preview,/OCR aplicado nas páginas: 1/);
     assert.match(preview,/O reconhecimento pode conter erros/);
     const dl=p.waitForEvent('download');await p.locator('#results article').getByRole('button',{name:/Baixar/}).click();
     const file=await dl;assert.equal(fs.readFileSync(await file.path(),'utf8'),preview);
     if(name.startsWith('misto')){
       assert.match(preview,/Páginas mistas .*texto nativo preservado/);
       assert.match(file.suggestedFilename(),/\.md$/);
     }else assert.match(file.suggestedFilename(),/\.txt$/);

   }
   // Explicit OCR attempt against a synthetic HTTP 200 HTML response.
   // The service worker refuses it and leaves no poisoned cache; retry the
   // same session only after a new user action, then perform real OCR.
   ocrInvalido=true;
   await p.locator('#file').setInputFiles({name:'falha-ocr-ficticia.pdf',mimeType:'application/pdf',buffer:pure});
   await p.locator('#optOcr').check();await p.locator('#btnConverter').click();
   await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelector('#results').textContent.includes('O OCR falhou'));
   assert.match(await p.locator('#results').textContent(),/recursos inválidos podem ser recusados/);
   assert(!/Documento de teste digitalizado/.test(await p.locator('#results pre').textContent()));
   assert(await p.evaluate(async()=>!(await(await caches.open('pdf-ia-ocr-r2')).match('/pdf-ia/ocr/tesseract.min.js'))));
   const falhasRede=requests.filter(r=>r.url.includes('/ocr/tesseract.min.js')).length;assert.equal(falhasRede,1);
   ocrInvalido=false;
   // No automatic retry: select an independent synthetic fixture explicitly.
   await p.waitForTimeout(150);assert.equal(requests.filter(r=>r.url.includes('/ocr/tesseract.min.js')).length,falhasRede);
   await p.locator('#filaLimpar').click();
   await convert(pure,'imagem-ficticia.pdf');
   assert.equal(requests.filter(r=>r.url.includes('/ocr/tesseract.min.js')).length,falhasRede+1);
   console.log('OCR HTTP 200 inválido recusado, cache limpo, nova tentativa explícita bem-sucedida na mesma sessão.');
   await p.waitForFunction(()=>document.querySelector('#progress').hidden);
   await p.locator('#results .busca-resultado summary').click();
   const buscaOcr=p.locator('#results').getByRole('searchbox',{name:'Palavra ou frase'});
   await buscaOcr.fill('Documento de teste digitalizado');await buscaOcr.press('Enter');
   await p.waitForFunction(()=>document.querySelector('#results .busca-status').textContent.includes('Página de origem: 1 (página contém OCR'));
   await buscaOcr.fill('OCR aplicado nas páginas');await buscaOcr.press('Enter');
   await p.waitForFunction(()=>document.querySelector('#results .busca-status').textContent.includes('Página de origem não atribuída'));
   const assetCount=await p.evaluate(async()=>(await(await caches.open('pdf-ia-ocr-r2')).keys()).length);
   assert(assetCount>=3,'motor OCR cacheado');
   assert(!requests.some(r=>r.method!=='GET'),'nenhum upload');
   assert.deepEqual(externos,[]);
   // Independent fresh context: real queue/output and subtitle draft remain
   // unchanged while the synthetic scanned-PDF DEMO uses the singleton.
   const cd=await b.newContext({viewport:{width:320,height:780},isMobile:true,hasTouch:true});
   await cd.route('**/*',route=>{const u=route.request().url();if(!u.startsWith(url)&&!u.startsWith('blob:')&&!u.startsWith('data:')){externos.push(u);return route.abort()}return route.continue()});
   const pd=await cd.newPage();pd.on('dialog',d=>d.type()==='beforeunload'?d.accept():d.dismiss());
   const inicioDemo=requests.length;
   await pd.goto(url+'/pdf-ia/');await pd.evaluate(()=>navigator.serviceWorker.ready);await pd.waitForFunction(()=>navigator.serviceWorker.controller!==null);
   await pd.locator('#file').setInputFiles({name:'controle-ficticio.pdf',mimeType:'application/pdf',buffer:mixed});
   await pd.locator('#demoLocal summary').click();assert.match(await pd.locator('#demoOcrNota').textContent(),/5 MB/);
   assert(await pd.locator('#demoOcrCancelar').isHidden());assert(!requests.slice(inicioDemo).some(r=>r.url.includes('/ocr/')));
   // Delay a genuine real-PDF conversion before its parser; DEMO must not
   // acquire the OCR singleton or mutate the ongoing conversion.
   await pd.evaluate(()=>{
     const native=PDFText.extract;
     PDFText.extract=async function(...a){window.realExtracao=true;await new Promise(r=>window.realLiberar=r);return native.apply(this,a);};
     window.restaurarReal=()=>PDFText.extract=native;
   });
   await pd.locator('#btnConverter').click();await pd.waitForFunction(()=>window.realExtracao);
   await pd.locator('#demoOcr').click();
   assert.match(await pd.locator('#demoEstado').textContent(),/Aguarde a conversão/);assert(await pd.locator('#demoOcrCancelar').isHidden());
   await pd.evaluate(()=>window.realLiberar());await pd.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelector('#results pre'));
   await pd.evaluate(()=>window.restaurarReal());
   const realPreview=await pd.locator('#results pre').textContent();assert.match(realPreview,/PROTOCOLO 123/);
   await pd.locator('#aba-yt').click();if(!(await pd.locator('#ytCola').isVisible()))await pd.locator('.yt-outras>summary').click();
   await pd.locator('#ytCola').fill('Rascunho fictício preservado durante o OCR DEMO.');await pd.locator('#aba-pdf').click();
   const snapshot=async()=>({fila:await pd.locator('#filaLista .fila-nome').allTextContents(),resultado:await pd.locator('#results pre').textContent(),rascunho:await pd.locator('#ytCola').inputValue()});
   const antesDemo=await snapshot();
   // Deterministic cancellation before the actual recognizer: no download or
   // partial result, and the real converter remains locked until release.
   await pd.evaluate(()=>{
     const native=OCR.reconhecer;
     OCR.reconhecer=async function(...a){window.demoReconhecendo=true;await new Promise(r=>window.demoLiberar=r);return native.apply(this,a);};
     window.restaurarDemo=()=>OCR.reconhecer=native;
   });
   await pd.locator('#demoOcr').click();await pd.waitForFunction(()=>window.demoReconhecendo);
   assert(await pd.locator('#btnConverter').isDisabled());assert(await pd.locator('#demoOcrCancelar').isVisible());
   await pd.locator('#demoOcrCancelar').click();assert.match(await pd.locator('#demoEstado').textContent(),/Cancelando OCR DEMO/);
   assert(await pd.locator('#btnConverter').isDisabled());
   await pd.evaluate(()=>window.demoLiberar());
   await pd.waitForFunction(()=>document.querySelector('#demoEstado').textContent.includes('OCR DEMO cancelado')&&!document.querySelector('#demoOcr').disabled);
   assert(await pd.locator('#demoPreview').isHidden());assert(await pd.locator('#demoAcoes').isHidden());assert(await pd.locator('#btnConverter').isEnabled());
   await pd.evaluate(()=>window.restaurarDemo());assert.deepEqual(await snapshot(),antesDemo);
   assert(!requests.slice(inicioDemo).some(r=>r.url.includes('/ocr/')));
   // Local failure is explicit and leaves the real state untouched.
   await pd.evaluate(()=>{const native=OCR.reconhecer;OCR.reconhecer=async()=>{throw Error('falha sintética de teste');};window.restaurarDemo=()=>OCR.reconhecer=native;});
   await pd.locator('#demoOcr').click();await pd.waitForFunction(()=>document.querySelector('#demoEstado').textContent.includes('OCR DEMO não concluído')&&!document.querySelector('#demoOcr').disabled);
   assert.match(await pd.locator('#demoEstado').textContent(),/falha sintética de teste/);assert(await pd.locator('#demoPreview').isHidden());
   await pd.evaluate(()=>window.restaurarDemo());assert.deepEqual(await snapshot(),antesDemo);
   // First real DEMO OCR starts only with an explicit click and downloads
   // the known static assets; original image PDF has no embedded text.
   await pd.locator('#demoOcr').click();
   await pd.waitForFunction(()=>document.querySelector('#demoEstado').textContent.includes('DEMO OCR → TXT')&&!document.querySelector('#demoOcr').disabled,undefined,{timeout:120000});
   const demoTexto=await pd.locator('#demoPreview').textContent();
   assert.match(demoTexto,/DEMO OCR.*pode conter erros/);assert.match(demoTexto,/imagem fictícia de estudo/i);assert.match(demoTexto,/Reconhecimento local de texto/i);
   assert(requests.slice(inicioDemo).some(r=>r.url.includes('/ocr/')));
   // Capture before download notifications, so the demo controls are
   // visible rather than obscured by a transient toast.
   await pd.waitForFunction(()=>document.querySelector('#avisos').children.length===0,undefined,{timeout:12000});
   fs.mkdirSync(path.join(root,'artifacts-publicacao'),{recursive:true});
   await pd.locator('#demoLocal').screenshot({path:path.join(root,'artifacts-publicacao','mobile-demo-ocr.png'),animations:'disabled'});
   const entradaDWait=pd.waitForEvent('download');await pd.locator('#demoEntrada').click();const entradaD=await entradaDWait;
   assert.equal(entradaD.suggestedFilename(),'demo-digitalizado.pdf');
   const bytesD=fs.readFileSync(await entradaD.path()),parsedD=await pd.evaluate(async a=>{
     const bytes=new Uint8Array(a),r=await PDFText.extract(bytes,{}),doc=await PDFText.openImages(bytes),pg=await doc.page(1,{});
     return {paginas:r.pages.length,linhas:r.pages[0].lines.length,imagens:pg.images.length};
   },Array.from(bytesD));assert.deepEqual(parsedD,{paginas:1,linhas:0,imagens:1});
   const saidaDWait=pd.waitForEvent('download');await pd.locator('#demoSaida').click();const saidaD=await saidaDWait;
   assert.equal(saidaD.suggestedFilename(),'demo-ocr.txt');assert.equal(fs.readFileSync(await saidaD.path(),'utf8'),demoTexto);
   assert.deepEqual(await snapshot(),antesDemo);assert(await pd.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
   await pd.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
   assert.deepEqual(await pd.evaluate(async()=>{const a=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}});return a.violations.map(v=>v.id);}),[]);


   await pd.locator('#demoLimpar').click();assert(await pd.locator('#demoPreview').isHidden());assert.deepEqual(await snapshot(),antesDemo);
   const antesOfflineDemo=requests.length;await cd.setOffline(true);await pd.reload();
   await pd.locator('#demoLocal summary').click();await pd.locator('#demoFormato').selectOption('md');await pd.locator('#demoOcr').click();
   await pd.waitForFunction(()=>document.querySelector('#demoEstado').textContent.includes('DEMO OCR → MD')&&!document.querySelector('#demoOcr').disabled,undefined,{timeout:120000});
   assert.match(await pd.locator('#demoPreview').textContent(),/Reconhecimento local de texto/i);
   assert(!requests.slice(antesOfflineDemo).some(r=>r.url.includes('/ocr/')));
   assert(await pd.locator('#fila').isHidden());
   console.log('DEMO_OCR',JSON.stringify({imagemOriginal:true,paginas:parsedD.paginas,camadaTexto:parsedD.linhas,imagens:parsedD.imagens,online:true,offline:true,cancelou:true,falhaClara:true,semCompeticao:true,estadoRealPreservado:true}));
   await cd.close();assert.deepEqual(externos,[]);assert(!requests.some(r=>r.method!=='GET'));
   const before=requests.length;servidorOffline=true;
   await c.setOffline(true);await p.reload();
   await p.locator('input[name=fmt][value=md]').check();
   await convert(mixed,'misto-ficticio.pdf');
   assert.match(await p.locator('#results').textContent(),/PROTOCOLO 123/);
   assert.match(await p.locator('#results').textContent(),/texto embutido preservado/);
   await p.locator('#results .busca-resultado summary').click();
   const buscaMisto=p.locator('#results').getByRole('searchbox',{name:'Palavra ou frase'});
   await buscaMisto.fill('PROTOCOLO 123');await buscaMisto.press('Enter');
   await p.waitForFunction(()=>document.querySelector('#results .busca-status').textContent.includes('Página de origem: 1 (página contém OCR'));
   await buscaMisto.fill('Documento de teste digitalizado');await buscaMisto.press('Enter');
   await p.waitForFunction(()=>document.querySelector('#results .busca-status').textContent.includes('Página de origem: 1 (página contém OCR'));
   // Imagens declaradas mas nunca pintadas e imagens cobertas não podem
   // entrar no OCR. A última pintura visível prevalece mesmo com reuso.
   const {paintedScanPDF}=require('./images-fixture.cjs');
   const hiddenB64=await p.evaluate(()=>{
     const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=600;
     const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,1200,600);
     ctx.fillStyle='black';ctx.font='56px Arial';ctx.fillText('PALAVRA FICTICIA OCULTA',60,180);
     ctx.fillText('NAO DEVE SER EXTRAIDA',60,290);
     return canvas.toDataURL('image/jpeg',0.98).split(',')[1];
   });
   const escondida=Buffer.from(hiddenB64,'base64');
   await p.waitForFunction(()=>document.querySelector('#progress').hidden);
   await p.locator('#filaLimpar').click();await p.locator('input[name=fmt][value=txt]').check();
   await convert(paintedScanPDF(jpeg,escondida,'ordered'),'ordem-visivel.pdf');
   let visivel=await p.locator('#results article pre').textContent();
   assert(!/FICTICIA OCULTA|NAO DEVE SER EXTRAIDA/i.test(visivel));
   for(const modo of ['clip','formclip']){
     await p.waitForFunction(()=>document.querySelector('#progress').hidden);
     await p.locator('#filaLimpar').click();
     await convert(paintedScanPDF(jpeg,escondida,modo),modo+'-visivel.pdf');
     visivel=await p.locator('#results article pre').textContent();
     assert(!/Material fictício sem dados pessoais/i.test(visivel),'linha fora do recorte não deve chegar ao OCR');
   }
   await p.waitForFunction(()=>document.querySelector('#progress').hidden);
   await p.locator('#filaLimpar').click();
   await p.locator('#file').setInputFiles({name:'imagem-coberta.pdf',mimeType:'application/pdf',buffer:paintedScanPDF(jpeg,escondida,'covered')});
   await p.locator('#optOcr').check();await p.locator('#btnConverter').click();
   await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelector('#results pre'),null,{timeout:120000});
   const cobertura=await p.locator('#results pre').textContent();
   assert(!/FICTICIA OCULTA|NAO DEVE SER EXTRAIDA/i.test(cobertura));
   assert.match(cobertura,/OCR sem resultado de texto/);
   await p.locator('#filaLimpar').click();
   await p.evaluate(()=>{window.ocrChamadasTeste=0;window.ocrOriginalTeste=OCR.reconhecer;OCR.reconhecer=(...args)=>{window.ocrChamadasTeste++;return window.ocrOriginalTeste(...args);};});
   await p.locator('#file').setInputFiles({name:'vetor-incerto.pdf',mimeType:'application/pdf',buffer:paintedScanPDF(jpeg,escondida,'vector')});
   await p.locator('#optOcr').check();await p.locator('#btnConverter').click();
   await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelector('#results pre'),null,{timeout:120000});
   const incerto=await p.locator('#results pre').textContent();
   assert.match(incerto,/pintura vetorial posterior pode ocultar/);
   assert(!/FICTICIA OCULTA|NAO DEVE SER EXTRAIDA/i.test(incerto));
   assert.equal(await p.evaluate(()=>window.ocrChamadasTeste),0,'OCR não pode ser chamado na composição incerta');
   await p.evaluate(()=>{OCR.reconhecer=window.ocrOriginalTeste;delete window.ocrOriginalTeste;delete window.ocrChamadasTeste;});
   // Página com >40 caracteres nativos: padrão não chama OCR; modo misto
   // explicitamente escolhido acrescenta corpo escaneado com nota.
   const cabecalho='PROTOCOLO DE TESTE 123 CABECALHO NATIVO LONGO PARA VALIDACAO';
   assert(cabecalho.length>40);
   await p.locator('#filaLimpar').click();
   await p.locator('#optOcr').check();assert(!await p.locator('#optOcrMisto').isChecked());
   await p.locator('#file').setInputFiles({name:'misto-longo.pdf',mimeType:'application/pdf',buffer:scanPDF(jpeg,cabecalho)});
   await p.locator('#btnConverter').click();
   await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelector('#results pre'),null,{timeout:120000});
   const padraoLongo=await p.locator('#results pre').textContent();
   assert.equal(padraoLongo,cabecalho);
   assert(!/Documento de teste digitalizado/i.test(padraoLongo));
   await p.locator('#optOcrMisto').check();
   await p.locator('#btnConverter').click();
   await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelector('#results pre'),null,{timeout:120000});
   const modoLongo=await p.locator('#results pre').textContent();
   assert(modoLongo.startsWith(padraoLongo),'texto nativo preservado integralmente');
   assert.match(modoLongo,/Documento de teste digitalizado/i);
   assert.match(modoLongo,/Reconhecimento de texto local/i);
   assert.match(modoLongo,/possíveis duplicações/);
   assert.match(modoLongo,/OCR misto solicitado para páginas com texto nativo e imagem grande: 1/);
   const mistoDl=p.waitForEvent('download');await p.locator('#results article').getByRole('button',{name:/Baixar/}).click();
   const mistoOut=await mistoDl;assert.equal(fs.readFileSync(await mistoOut.path(),'utf8'),modoLongo);
   console.log('OCR misto longo: padrão '+padraoLongo.length+' caracteres nativos; opt-in '+modoLongo.slice(0,modoLongo.lastIndexOf('\n\n[NOTA')).length+' caracteres reconhecidos antes da nota.');
   await p.locator('#filaLimpar').click();
   await p.evaluate(()=>{window.ocrChamadasMisto=0;window.ocrOriginalMisto=OCR.reconhecer;OCR.reconhecer=(...args)=>{window.ocrChamadasMisto++;return window.ocrOriginalMisto(...args);};});
   for(const modo of ['small','vector']){
     const opts=modo==='small'?{small:true}:{vector:true};
     await p.locator('#file').setInputFiles({name:modo+'-misto.pdf',mimeType:'application/pdf',buffer:scanPDF(jpeg,cabecalho,1,opts)});
     await p.locator('#btnConverter').click();
     await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelector('#results pre'),null,{timeout:120000});
     const txt=await p.locator('#results pre').textContent();
     assert(txt.startsWith(cabecalho));
     assert(!/Documento de teste digitalizado/i.test(txt));
     if(modo==='small')assert.equal(txt,cabecalho);
     else assert.match(txt,/pintura vetorial posterior pode ocultar/);
     await p.locator('#filaLimpar').click();
   }
   assert.equal(await p.evaluate(()=>window.ocrChamadasMisto),0,'imagem pequena ou composição incerta não chama OCR misto');
   await p.evaluate(()=>{OCR.reconhecer=window.ocrOriginalMisto;delete window.ocrOriginalMisto;delete window.ocrChamadasMisto;});
   await p.locator('#optOcr').uncheck();assert(await p.locator('#optOcrMisto').isDisabled());assert(!await p.locator('#optOcrMisto').isChecked());
   await p.locator('#optOcr').check();
   // Cancelamento após a primeira de duas páginas escaneadas: OCR incompleto
   // fica explícito no arquivo exportado, não apenas no aviso visual.
   await p.waitForFunction(()=>document.querySelector('#progress').hidden);
   assert.equal(await p.locator('#filaLista li').count(),0);
   await p.locator('input[name=fmt][value=txt]').check();
   await p.locator('#file').setInputFiles({name:'ocr-interrompido.pdf',mimeType:'application/pdf',buffer:scanPDF(jpeg,false,2)});
   await p.locator('#optOcr').check();
   await p.evaluate(()=>{
     const el=document.querySelector('#progressText');
     const obs=new MutationObserver(()=>{
       if(el.textContent.includes('OCR da página 2')){obs.disconnect();document.querySelector('#btnCancel').click();}
     });obs.observe(el,{childList:true,characterData:true,subtree:true});
   });
   await p.locator('#btnConverter').click();
   await p.waitForFunction(()=>document.querySelector('#results').textContent.includes('Conversão cancelada'),null,{timeout:120000});
   const interrompido=await p.locator('#results article pre').textContent();
   assert.match(interrompido,/Documento de teste digitalizado/i);
   assert.match(interrompido,/interrompida durante OCR/);
   assert.match(interrompido,/OCR aplicado nas páginas: 1/);
   assert.match(interrompido,/OCR não concluído: 2/);
   assert.match(interrompido,/sem texto extraído: 2/);
   const dlParcial=p.waitForEvent('download');
   await p.locator('#results article').filter({has:p.locator('pre')}).getByRole('button',{name:/Baixar/}).click();
   const parcial=await dlParcial;
   assert.equal(parcial.suggestedFilename(),'ocr-interrompido-parcial.txt');
   assert.equal(fs.readFileSync(await parcial.path(),'utf8'),interrompido);
   // Actual engine progress across two pages and a second file. A reused
   // worker must report the active page/file, not the first callback forever.
   await p.locator('#filaLimpar').click();
   const arquivosProgresso=[
     {name:'ocr-ativo-a.pdf',mimeType:'application/pdf',buffer:scanPDF(jpeg,false,2)},
     {name:'ocr-ativo-b.pdf',mimeType:'application/pdf',buffer:pure}
   ];
   await p.locator('#file').setInputFiles(arquivosProgresso);await p.locator('#optOcr').check();
   await p.evaluate(()=>{
     const el=document.querySelector('#progressText'),barra=document.querySelector('#progressBar');
     window.ocrProgresso={linhas:[],depoisCancel:[],cancelarSegunda:false,cancelou:false};
     const obs=new MutationObserver(()=>{
       const texto=el.textContent;
       if(!texto.includes('Reconhecendo texto'))return;
       const estado={texto,width:barra.style.width};
       if(window.ocrProgresso.cancelou){window.ocrProgresso.depoisCancel.push(estado);return;}
       window.ocrProgresso.linhas.push(estado);
       if(window.ocrProgresso.cancelarSegunda&&texto.includes('ocr-ativo-b.pdf · OCR página 1')){
         window.ocrProgresso.cancelou=true;document.querySelector('#btnCancel').click();
         window.ocrProgresso.canceladoEm=el.textContent;
       }
     });obs.observe(el,{childList:true,characterData:true,subtree:true});
     window.pararObsOcr=()=>obs.disconnect();
   });
   await p.locator('#btnConverter').click();
   await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelectorAll('#results pre').length===2,undefined,{timeout:120000});
   const progressoReal=await p.evaluate(()=>window.ocrProgresso);
   for(const esperado of ['ocr-ativo-a.pdf · OCR página 1 (1/2)','ocr-ativo-a.pdf · OCR página 2 (2/2)','ocr-ativo-b.pdf · OCR página 1 (1/1)']){
     assert(progressoReal.linhas.some(v=>v.texto.includes(esperado)&&/^\d+%$/.test(v.width)),JSON.stringify({esperado,linhas:progressoReal.linhas}));
   }
   const saidasOcrIntegrais=await p.locator('#results pre').allTextContents();
   assert.match(saidasOcrIntegrais[0],/OCR aplicado nas páginas: 1–2/);
   assert.match(saidasOcrIntegrais[1],/Documento de teste digitalizado/i);
   // Cancel during real recognition of the second file, after the first is
   // complete. The progress callback must not overwrite the stopping state.
   await p.evaluate(()=>{window.ocrProgresso.cancelarSegunda=true;window.ocrProgresso.linhas=[];});
   await p.locator('#btnConverter').click();
   await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelector('#results').textContent.includes('Conversão cancelada'),undefined,{timeout:120000});
   const progressoCancel=await p.evaluate(()=>window.ocrProgresso);
   assert(progressoCancel.cancelou);assert.match(progressoCancel.canceladoEm,/Parando após a etapa atual/);
   assert.deepEqual(progressoCancel.depoisCancel,[]);
   const saidasOcrParciais=await p.locator('#results pre').allTextContents();
   assert.equal(saidasOcrParciais.length,2);assert.equal(saidasOcrParciais[0],saidasOcrIntegrais[0]);
   assert.match(saidasOcrParciais[1],/interrompida durante OCR/);
   assert(!/Documento de teste digitalizado/i.test(saidasOcrParciais[1]));
   assert.equal(await p.locator('#filaLista li').count(),2);assert(await p.locator('#btnConverter').isEnabled());
   await p.evaluate(()=>window.pararObsOcr());
   // A new explicit conversion after cleanup returns both original outputs.
   await p.locator('#btnConverter').click();
   await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelectorAll('#results pre').length===2,undefined,{timeout:120000});
   assert.deepEqual(await p.locator('#results pre').allTextContents(),saidasOcrIntegrais);
   console.log('OCR_PROGRESSO_ATIVO',JSON.stringify({arquivos:2,paginas:3,callbacksAtivos:progressoReal.linhas.length,cancelouDuranteReconhecimento:true,callbacksAposCancel:progressoCancel.depoisCancel.length,anteriorPreservado:true,repeticaoIgual:true}));
   const novas=requests.slice(before);console.log('Pedidos após desligar servidor:',novas);
   assert(novas.every(r=>r.offline),'servidor incapaz de servir recursos');
   assert(!novas.some(r=>r.url.includes('/ocr/')),'nenhum recurso OCR solicitado da rede offline');
   console.log('OCR real de PDF imagem e página mista, online local e offline após reload aprovados.');
 }finally{if(b)await b.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
