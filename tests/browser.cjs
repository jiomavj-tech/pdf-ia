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
    const pdf=await fixture.pdf();
    await fixture.setContent(Array.from({length:12},(_,i)=>'<section style="break-after:page"><h1>Pagina ficticia '+(i+1)+'</h1><p>Conteudo sintético para cancelamento e preservacao.</p></section>').join(''));
    const multipage=await fixture.pdf();
    await fixture.setContent('<div style="break-after:page">Primeira página fictícia</div><p>Documento de teste, segundo resultado distinto.</p>');
    const segundoPdf=await fixture.pdf();
    await fixture.setContent('<div style="position:absolute;left:45px;top:40px;font-size:24px">Estudo de duas colunas</div>'+Array.from({length:5},(_,i)=>'<div style="position:absolute;left:45px;top:'+(120+i*24)+'px;font-size:14px">Linha '+['um','dois','tres','quatro','cinco'][i]+' da coluna esquerda</div><div style="position:absolute;left:380px;top:'+(120+i*24)+'px;font-size:14px">Frase '+['um','dois','tres','quatro','cinco'][i]+' da coluna direita</div>').join(''));
    const colpdf=await fixture.pdf();await fixture.close();
    const p=await c.newPage();let impedirSaidaTeste=false;p.on('dialog',d=>d.type()==='beforeunload'&&!impedirSaidaTeste?d.accept():d.dismiss()); const errors=[]; p.on('pageerror',e=>errors.push(e.message));
    await p.goto(url+'/sibling/');await p.evaluate(async ()=>{
      await caches.open('outro-app-v1');
      const antigo=await caches.open('pdf-ia-v21');
      await antigo.put('/pdf-ia/ocr/worker.min.js',await fetch('/pdf-ia/ocr/worker.min.js'));
      const r1=await caches.open('pdf-ia-ocr-r1');
      await r1.put('/pdf-ia/ocr/worker.min.js',new Response('motor anterior inválido'));
      await r1.put('/pdf-ia/ocr/por.traineddata.gz',new Response('modelo inválido'));
      await antigo.put('/pdf-ia/ocr/private-file.pdf',new Response('não migrar'));
    });
    await p.goto(url+'/pdf-ia/');await p.evaluate(()=>navigator.serviceWorker.ready);
    await p.waitForFunction(()=>navigator.serviceWorker.controller!==null);
    assert((await p.evaluate(()=>caches.keys())).includes('outro-app-v1'));
    assert.equal(await p.locator('#versaoApp').textContent(),'91');
    const guard=()=>p.evaluate(()=>{const e=new Event('beforeunload',{cancelable:true});window.dispatchEvent(e);return e.defaultPrevented;});
    assert.equal(await guard(),false);assert(await p.locator('#sessaoLocalAviso').isHidden());
    await p.locator('#aba-yt').click();if(!(await p.locator('#ytCola').isVisible()))await p.locator('.yt-outras>summary').click();
    await p.locator('#ytCola').fill('Rascunho sintético de sessão.');
    assert.equal(await guard(),true);assert(await p.locator('#sessaoLocalAviso').isVisible());
    await p.locator('#ytLimparCola').click();assert.equal(await guard(),false);
    await p.locator('#aba-pdf').click();
    assert(await p.locator('#batch').isHidden());assert(await p.locator('#ytBatch').isHidden());
    // Nunca partilha parâmetros/fragmentos do endereço nem o texto dos documentos.
    await p.evaluate(()=>history.replaceState(null,'','?sintetico=NAO_PARTILHAR#marca_privada'));
    await p.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{window.__linkCopiado=text}}}));
    await p.locator('#btnShare').click();
    const convite=new URL(await p.locator('#shWhats').getAttribute('href')).searchParams.get('text');
    assert(convite.endsWith(url+'/pdf-ia/'));assert(!convite.includes('NAO_PARTILHAR'));assert(!convite.includes('marca_privada'));
    const email=new URL(await p.locator('#shMail').getAttribute('href')).searchParams.get('body');
    assert(email.endsWith(url+'/pdf-ia/'));assert(!email.includes('NAO_PARTILHAR'));
    await p.locator('#shCopy').click();await p.waitForFunction(()=>window.__linkCopiado);
    assert.equal(await p.evaluate(()=>window.__linkCopiado),url+'/pdf-ia/');
    await p.evaluate(()=>{delete navigator.clipboard;history.replaceState(null,'','./')});

    const shaWorker=require('node:crypto').createHash('sha256').update(fs.readFileSync(path.join(root,'ocr/worker.min.js'))).digest('hex');
    const migrado=await p.evaluate(async()=>{const cache=await caches.open('pdf-ia-ocr-r2'),r=await cache.match('/pdf-ia/ocr/worker.min.js');return {
      sha:Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await r.arrayBuffer())),x=>x.toString(16).padStart(2,'0')).join(''),
      privado:!!(await cache.match('/pdf-ia/ocr/private-file.pdf')),modeloInvalido:!!(await cache.match('/pdf-ia/ocr/por.traineddata.gz'))
    };});assert.deepEqual(migrado,{sha:shaWorker,privado:false,modeloInvalido:false});
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
    await c.setOffline(true);await p.goto(url+'/pdf-ia/?offline=1');
    assert.equal(await p.evaluate(async()=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await (await fetch('ocr/worker.min.js')).arrayBuffer())),x=>x.toString(16).padStart(2,'0')).join('')),shaWorker);
    assert.equal(await p.locator('#versaoApp').textContent(),'91');
    assert(await p.locator('#batch').isHidden());assert(await p.locator('#ytBatch').isHidden());
    // Offline after verified precache, isolated original demo PDF/VTT.
    await p.locator('#demoLocal summary').click();
    await p.locator('#demoPdf').click();await p.locator('#demoPreview').waitFor();
    const demoPdfTexto=await p.locator('#demoPreview').textContent();
    assert.match(demoPdfTexto,/DEMO - Caderno de estudo/);assert.match(demoPdfTexto,/nota fictícia/);assert.match(demoPdfTexto,/\[página 1\]/);
    const demoInputWait=p.waitForEvent('download');await p.locator('#demoEntrada').click();const demoInput=await demoInputWait;
    assert.equal(demoInput.suggestedFilename(),'demo-caderno.pdf');const demoBytes=fs.readFileSync(await demoInput.path());assert.equal(demoBytes.subarray(0,8).toString(),'%PDF-1.4');
    const demoParsed=await p.evaluate(bytes=>PDFText.extract(new Uint8Array(bytes),{}),Array.from(demoBytes));assert.equal(demoParsed.pages.length,1);assert(demoParsed.pages[0].lines.some(l=>l.text.includes('fictícia')));
    const demoOutputWait=p.waitForEvent('download');await p.locator('#demoSaida').click();const demoOutput=await demoOutputWait;
    assert.equal(demoOutput.suggestedFilename(),'demo-pdf.txt');assert.equal(fs.readFileSync(await demoOutput.path(),'utf8'),demoPdfTexto);
    await p.locator('#demoFormato').selectOption('md');await p.locator('#demoVtt').click();
    await p.waitForFunction(()=>document.querySelector('#demoEstado').textContent.includes('DEMO VTT'));
    const demoVttTexto=await p.locator('#demoPreview').textContent();assert.match(demoVttTexto,/# DEMO .*legenda fictícia/);assert.match(demoVttTexto,/esta fala é fictícia/);
    const demoVttWait=p.waitForEvent('download');await p.locator('#demoSaida').click();const demoVttOut=await demoVttWait;
    assert.equal(demoVttOut.suggestedFilename(),'demo-vtt.md');assert.equal(fs.readFileSync(await demoVttOut.path(),'utf8'),demoVttTexto);
    await p.locator('#demoLimpar').click();assert(await p.locator('#demoPreview').isHidden());assert(await p.locator('#fila').isHidden());assert(await p.locator('#ytLote').isHidden());
    assert.equal(await guard(),false);await p.locator('#demoLocal summary').click();
    console.log('DEMO original: PDF/VTT locais em modo offline após precache, download de entrada/saída, limpeza só demo e filas vazias.');
    // Large PDF queue, visual pagination only; all admitted records survive.
    const filaGrande=Array.from({length:81},(_,i)=>({name:'fila-'+String(81-i).padStart(3,'0')+'.pdf',mimeType:'application/pdf',buffer:pdf}));
    filaGrande.splice(11,0,{name:'fila-071.pdf',mimeType:'application/pdf',buffer:pdf});
    await p.locator('#file').setInputFiles(filaGrande);
    await p.waitForFunction(()=>document.querySelector('#filaResumo').textContent.includes('82 arquivos'));
    assert.equal(await p.locator('#filaLista li').count(),40);assert.match(await p.locator('#filaAviso').textContent(),/nome e tamanho iguais foram mantidos/);
    assert.equal(await p.locator('#filaLista .fila-nome').first().textContent(),'fila-081.pdf');
    await p.locator('#filaUltima').click();await p.waitForFunction(()=>document.querySelector('#filaPaginaInfo').textContent.includes('81–82 de 82'));
    assert.equal(await p.locator('#filaLista li').count(),2);
    const removeUltima=p.locator('#filaLista .fila-x').last();await removeUltima.click();
    await p.waitForFunction(()=>document.querySelector('#filaPaginaInfo').textContent.includes('81–81 de 81'));
    assert.equal(await p.locator('#filaLista li').count(),1);
    await p.locator('#filaLista .fila-x').last().click();await p.waitForFunction(()=>document.querySelector('#filaPaginaInfo').textContent.includes('41–80 de 80'));
    assert.equal(await p.locator('#filaLista li').count(),40);
    assert(await p.locator('#filaLista .fila-x').last().evaluate(e=>document.activeElement===e));
    await p.locator('#filaOrdenar').click();await p.waitForFunction(()=>document.querySelector('#filaPaginaInfo').textContent.includes('1–40 de 80'));
    assert.equal(await p.locator('#filaLista .fila-nome').first().textContent(),'fila-003.pdf');
    assert.match(await p.locator('#btnConverter').textContent(),/Converter 80 arquivos/);
    await p.setViewportSize({width:320,height:720});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
    await p.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
    const filaAxe=await p.evaluate(async()=>{const a=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}});return a.violations.map(v=>v.id);});assert.deepEqual(filaAxe,[]);
    await p.setViewportSize({width:390,height:844});
    await p.locator('#btnConverter').click();await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelectorAll('#results pre').length===80);
    assert(await p.locator('#batch').isVisible());
    const bytesFila=(await p.locator('#results pre').allTextContents()).reduce((n,t)=>n+Buffer.byteLength(t,'utf8'),0);
    assert.match(await p.locator('#batchCount').getAttribute('title'),new RegExp('^'+bytesFila+' bytes UTF-8'));
    assert.match(await p.locator('#results article .stat.savings em').first().textContent(),/menor que o PDF \(bytes\)/);
    const filaZipWait=p.waitForEvent('download');await p.locator('#btnZip').click();const filaZip=await filaZipWait;
    const zi=await p.evaluate(bytes=>ReadZip.listar(new Uint8Array(bytes)).map(x=>x.nome),Array.from(fs.readFileSync(await filaZip.path())));
    assert.equal(zi.length,80);assert(zi.includes('fila-003.txt'));assert(zi.includes('fila-081.txt'));assert(zi.includes('fila-071.txt'));assert(zi.includes('fila-071 (2).txt'));
    assert(!zi.includes('fila-001.txt')&&!zi.includes('fila-002.txt'));
    console.log('FILA_PAGINADA',JSON.stringify({entrada:82,visiveisMax:40,removidos:2,convertidos:80,zip:zi.length,duplicataPreservada:true,axe320:true}));
    await p.locator('#filaLimpar').click();assert(await p.locator('#fila').isHidden());
    // Compressed synthetic PDF whose text output is larger than the input bytes.
    const zlibDemo=require('node:zlib');
    const fluxoGrande=Array.from({length:60},(_,i)=>'BT /F1 12 Tf 1 0 0 1 32 '+(1500-i*18)+' Tm (Frase sintetica de tamanho medido em bytes: Acao e revisao do texto.) Tj ET').join('\n');
    const comprimido=zlibDemo.deflateSync(Buffer.from(fluxoGrande));
    const objetos=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 700 1600] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>','<< /Filter /FlateDecode /Length '+comprimido.length+' >>\nstream\n'+comprimido.toString('latin1')+'\nendstream','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'];
    let fonteM='%PDF-1.4\n',offsM=[0];objetos.forEach((o,i)=>{offsM.push(fonteM.length);fonteM+=(i+1)+' 0 obj\n'+o+'\nendobj\n';});
    const xM=fonteM.length;fonteM+='xref\n0 '+offsM.length+'\n0000000000 65535 f \n'+offsM.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsM.length+' /Root 1 0 R >>\nstartxref\n'+xM+'\n%%EOF\n';
    const pdfM=Buffer.from(fonteM,'latin1');
    await p.locator('#file').setInputFiles({name:'metrica-maior.pdf',mimeType:'application/pdf',buffer:pdfM});
    await p.locator('#btnConverter').click();await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelector('#results pre'));
    assert(await p.locator('#batch').isHidden());
    assert.match(await p.locator('#results article .stat.savings em').textContent(),/maior que o PDF \(bytes\)/);
    const metDlWait=p.waitForEvent('download');await p.locator('#results article').getByRole('button',{name:/Baixar/}).click();const metDl=await metDlWait;
    const metBytes=fs.readFileSync(await metDl.path()).length;assert(metBytes>pdfM.length);
    assert.equal(await p.locator('#results article .meta').getAttribute('title'),'Entrada: '+pdfM.length+' bytes; saída UTF-8: '+metBytes+' bytes.');
    console.log('METRICA_PDF',JSON.stringify({entrada:pdfM.length,saida:metBytes,rotulo:'maior em bytes'}));
    await p.locator('#filaLimpar').click();
    await p.locator('#file').setInputFiles({name:'teste.pdf',mimeType:'application/pdf',buffer:pdf});
    assert.equal(await guard(),true);assert(await p.locator('#sessaoLocalAviso').isVisible());
    await p.locator('h1').click(); // sticky activation for browser-native beforeunload
    impedirSaidaTeste=true;
    const saida=p.waitForEvent('dialog',{predicate:d=>d.type()==='beforeunload',timeout:10000});
    await p.evaluate(()=>{setTimeout(()=>location.reload(),0);});
    await saida;impedirSaidaTeste=false;
    assert.equal(await p.locator('#filaLista li').count(),1);
    await p.locator('#filaLimpar').click();assert.equal(await guard(),false);
    await p.locator('#file').setInputFiles({name:'teste.pdf',mimeType:'application/pdf',buffer:pdf});
    await p.locator('#pages').fill('0');await p.locator('#btnConverter').click();
    assert.match(await p.locator('#results').textContent(),/Intervalo de páginas inválido/);
    assert.equal(await p.locator('#results article pre').count(),0);
    await p.locator('#pages').fill('999');await p.locator('#btnConverter').click();
    await p.waitForFunction(()=>document.querySelector('#results').textContent.includes('Nenhuma página pedida existe'));
    await p.locator('#pages').fill('1-2');await p.locator('#btnConverter').click();
    await p.locator('#results article pre').first().waitFor();
    assert.match(await p.locator('#results').textContent(),/1 página\(s\) do intervalo não existem/);
    assert.match(await p.locator('#results').textContent(),/Documento de teste/);
    const faixaExport=await p.locator('#results article pre').textContent();
    assert.match(faixaExport,/Páginas solicitadas: 1–2/);
    assert.match(faixaExport,/inexistentes no PDF: 2/);
    assert.match(faixaExport,/Páginas processadas pelo extrator: 1/);
    await p.locator('#results .busca-resultado summary').click();
    const faixaBusca=p.locator('#results').getByRole('searchbox',{name:'Palavra ou frase'});
    await faixaBusca.fill('inexistentes no PDF');await faixaBusca.press('Enter');
    await p.waitForFunction(()=>document.querySelector('#results .busca-status').textContent.includes('Página de origem não atribuída'));
    await faixaBusca.fill('Documento de teste');await faixaBusca.press('Enter');
    await p.waitForFunction(()=>document.querySelector('#results .busca-status').textContent.includes('Página de origem: 1'));
    const faixaDownload=p.waitForEvent('download');
    await p.locator('#results article').getByRole('button',{name:/Baixar/}).click();
    const faixaFile=await faixaDownload;assert.equal(faixaFile.suggestedFilename(),'teste-parcial.txt');
    assert.equal(fs.readFileSync(await faixaFile.path(),'utf8'),faixaExport);
    await p.locator('#pages').fill('');await p.locator('#btnConverter').click();
    await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelector('#results article pre'));
    const semFaixa=await p.locator('#results article pre').textContent();
    assert(!semFaixa.includes('[NOTA DO PDF → IA'));
    assert.equal(faixaExport.slice(0,faixaExport.lastIndexOf('\n\n[NOTA DO PDF → IA')),semFaixa);
    const different=Buffer.from(pdf);different[different.length-2]^=1;
    await p.locator('#file').setInputFiles({name:'teste.pdf',mimeType:'application/pdf',buffer:different});
    assert.equal(await p.locator('#filaLista li').count(),2);
    assert.match(await p.locator('#filaAviso').textContent(),/foram mantidos/);
    await p.locator('#filaLimpar').click();
    await p.locator('#pages').fill('');
    await p.locator('#file').setInputFiles([{name:'a.pdf',mimeType:'application/pdf',buffer:pdf},{name:'b.pdf',mimeType:'application/pdf',buffer:pdf}]);
    await p.locator('#btnConverter').click();await p.locator('#batch').waitFor({state:'visible'});
    await p.locator('input[name=fmt][value=md]').check();
    const dlPDF=p.waitForEvent('download');await p.locator('#btnJoin').click();
    const pdfJoined=await dlPDF;assert.equal(pdfJoined.suggestedFilename(),'documentos-juntos.txt');
    assert.match(fs.readFileSync(await pdfJoined.path(),'utf8'),/===== a =====/);
    await p.locator('#filaLimpar').click();
    await p.locator('input[name=fmt][value=txt]').check();
    await p.locator('#file').setInputFiles([{name:'homonimo.pdf',mimeType:'application/pdf',buffer:pdf},{name:'homonimo.pdf',mimeType:'application/pdf',buffer:segundoPdf}]);
    await p.locator('#btnConverter').click();await p.locator('#batch').waitFor({state:'visible'});
    const globalPdf=p.locator('#buscaLotePDF'),gStatus=globalPdf.locator('.busca-status');
    const pdfPreviews=await p.locator('#results pre').allTextContents();
    assert.equal(pdfPreviews.length,2);
    const zipBytes=async(btn)=>{
      const prom=p.waitForEvent('download');await p.locator(btn).click();
      const d=await prom;return p.evaluate(async bytes=>{
        const z=new Uint8Array(bytes);return Promise.all(ReadZip.listar(z).map(async x=>[x.nome,new TextDecoder().decode(await ReadZip.extrair(z,x))]));
      },Array.from(fs.readFileSync(await d.path())));
    };
    const pdfZipBefore=await zipBytes('#btnZip');
    await globalPdf.locator('summary').click();
    const globalInput=globalPdf.getByRole('searchbox',{name:'Palavra ou frase'});
    await globalInput.fill('documento de teste');await globalInput.press('Enter');
    await p.waitForFunction(()=>document.querySelector('#buscaLotePDF .busca-status').textContent.includes('Ocorrência 1 de 2'));
    assert.match(await gStatus.textContent(),/Arquivo 1 de 2: homonimo.txt/);
    assert.match(await gStatus.textContent(),/Página de origem: 1/);
    assert.match(await gStatus.textContent(),/2 arquivo\(s\) com ocorrências/);
    await globalPdf.getByRole('button',{name:'Próxima ocorrência'}).click();
    assert.match(await gStatus.textContent(),/Arquivo 2 de 2: homonimo/);
    assert.match(await gStatus.textContent(),/Página de origem: 2/);
    assert.match(await globalPdf.locator('.busca-trecho').textContent(),/segundo resultado distinto/);
    await p.evaluate(()=>{window.loteCopied='';window.loteClipboard=Object.getOwnPropertyDescriptor(navigator,'clipboard');Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async v=>{window.loteCopied=v;}}});});
    await globalPdf.getByRole('button',{name:'Copiar trecho'}).click();
    await p.waitForFunction(()=>window.loteCopied.includes('segundo resultado distinto'));
    assert(!await p.evaluate(()=>window.loteCopied.includes('informacao privada')));
    await p.evaluate(()=>{if(window.loteClipboard)Object.defineProperty(navigator,'clipboard',window.loteClipboard);else delete navigator.clipboard;});
    await p.setViewportSize({width:320,height:700});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
    await p.setViewportSize({width:390,height:844});
    assert.deepEqual(await p.locator('#results pre').allTextContents(),pdfPreviews);
    assert.deepEqual(await zipBytes('#btnZip'),pdfZipBefore);
    const selPdf=p.locator('#selecaoPDF'),selPdfBoxes=selPdf.getByRole('checkbox');
    await selPdf.locator('summary').click();assert.equal(await selPdfBoxes.count(),2);
    assert(await selPdfBoxes.first().isChecked());assert(await selPdfBoxes.last().isChecked());
    await selPdf.getByRole('button',{name:'Desmarcar todos',exact:true}).click();
    assert(await p.locator('#btnZip').isDisabled());assert(await p.locator('#btnJoin').isDisabled());
    await selPdfBoxes.last().check();
    assert.match(await p.locator('#btnZip').textContent(),/Baixar seleção/);
    const filteredPdf=await zipBytes('#btnZip');
    assert.equal(filteredPdf.length,2);assert.equal(filteredPdf[0][0],'LEIA-ME-selecao.txt');
    assert.match(filteredPdf[0][1],/1 de 2 resultados convertidos/);
    assert.match(filteredPdf[0][1],/O lote original foi concluído/);
    assert.equal(filteredPdf[1][1],pdfPreviews[1]);
    assert(!JSON.stringify(filteredPdf).includes('informacao privada'));
    const filteredJoinPromise=p.waitForEvent('download');await p.locator('#btnJoin').click();
    const filteredJoined=await filteredJoinPromise;
    assert.equal(filteredJoined.suggestedFilename(),'documentos-juntos-selecao.txt');
    const filteredText=fs.readFileSync(await filteredJoined.path(),'utf8');
    assert.match(filteredText,/1 de 2 resultados convertidos/);assert(filteredText.endsWith(pdfPreviews[1]));
    assert(!filteredText.includes('informacao privada'));
    // A seleção capturada no clique não muda enquanto o ZIP assíncrono termina.
    await p.evaluate(()=>{
      window.makeZipReal=MakeZip.makeZip;MakeZip.makeZip=async function(entries,progress){
        await new Promise(resolve=>window.releaseSyntheticZip=resolve);
        return window.makeZipReal(entries,progress);
      };
    });
    const snapshotZipWait=p.waitForEvent('download');await p.locator('#btnZip').click();
    await p.waitForFunction(()=>typeof window.releaseSyntheticZip==='function');
    await selPdfBoxes.last().uncheck();await selPdfBoxes.first().check();
    assert(await p.locator('#btnZip').isDisabled());
    await p.evaluate(()=>window.releaseSyntheticZip());
    const snapshotZip=await snapshotZipWait;
    const snapshotData=await p.evaluate(async bytes=>{
      const z=new Uint8Array(bytes);return Promise.all(ReadZip.listar(z).map(async x=>[x.nome,new TextDecoder().decode(await ReadZip.extrair(z,x))]));
    },Array.from(fs.readFileSync(await snapshotZip.path())));
    assert.deepEqual(snapshotData,filteredPdf);
    await p.evaluate(()=>{MakeZip.makeZip=window.makeZipReal;delete window.releaseSyntheticZip;delete window.makeZipReal;});
    assert(await selPdfBoxes.first().isChecked());assert(!await selPdfBoxes.last().isChecked());
    assert(!await p.locator('#btnZip').isDisabled());

    assert.deepEqual(await p.locator('#results pre').allTextContents(),pdfPreviews);
    await p.setViewportSize({width:320,height:700});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
    await p.setViewportSize({width:390,height:844});
    await selPdf.getByRole('button',{name:'Marcar todos',exact:true}).click();
    assert.deepEqual(await zipBytes('#btnZip'),pdfZipBefore);

    assert(await p.evaluate(()=>!JSON.stringify(Object.entries(localStorage)).includes('documento de teste')&&!JSON.stringify(Object.entries(sessionStorage)).includes('documento de teste')));
    await p.locator('#filaLimpar').click();assert.equal(await globalPdf.locator('details').count(),0);
    // ZIP com dois PDFs sintéticos em pastas distintas. Nome CP437 preservado;
    // caminho de origem somente no rótulo local, não no ZIP exportado.
    const makeStoredZip=async(bodies,pastas=false)=>Buffer.from(await p.evaluate(({bodies,pastas})=>{
      const enc=new TextEncoder(),all=[],central=[];let off=0;
      for(let i=0;i<bodies.length;i++){
        const name=enc.encode(pastas?(i===0?'pasta-X/relatorio.pdf':'pasta-Z/relatorio.pdf'):'p'+i+'.pdf');
        if(pastas)name[6]=i===0?0x82:0x84; // é / ä CP437; flag EFS desligada
        const data=new Uint8Array(bodies[i]),crc=MakeZip._crc32(data);
        const l=new Uint8Array(30),lv=new DataView(l.buffer);lv.setUint32(0,0x04034b50,true);lv.setUint16(4,20,true);lv.setUint32(14,crc,true);lv.setUint32(18,data.length,true);lv.setUint32(22,data.length,true);lv.setUint16(26,name.length,true);
        const c=new Uint8Array(46),cv=new DataView(c.buffer);cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);cv.setUint32(16,crc,true);cv.setUint32(20,data.length,true);cv.setUint32(24,data.length,true);cv.setUint16(28,name.length,true);cv.setUint32(42,off,true);
        all.push(l,name,data);central.push(c,name);off+=l.length+name.length+data.length;
      }
      const bytes=central.reduce((n,a)=>n+a.length,0),end=new Uint8Array(22),ev=new DataView(end.buffer);ev.setUint32(0,0x06054b50,true);ev.setUint16(8,bodies.length,true);ev.setUint16(10,bodies.length,true);ev.setUint32(12,bytes,true);ev.setUint32(16,off,true);
      return new Blob([...all,...central,end]).arrayBuffer().then(a=>Array.from(new Uint8Array(a)));
    },{bodies:bodies.map(x=>Array.from(x)),pastas}));
    const pathArchive=await makeStoredZip([pdf,segundoPdf],true);
    await p.locator('#file').setInputFiles({name:'pastas.zip',mimeType:'application/zip',buffer:pathArchive});
    await p.waitForFunction(()=>document.querySelectorAll('#filaLista li').length===2);
    assert.match(await p.locator('#filaLista').textContent(),/pasta-é\/relatorio.pdf/);
    assert.match(await p.locator('#filaLista').textContent(),/pasta-ä\/relatorio.pdf/);
    await p.locator('#btnConverter').click();await p.locator('#batch').waitFor({state:'visible'});
    await p.locator('#buscaLotePDF summary').click();
    const gZip=p.locator('#buscaLotePDF');
    await gZip.getByRole('searchbox',{name:'Palavra ou frase'}).fill('documento de teste');await gZip.getByRole('searchbox',{name:'Palavra ou frase'}).press('Enter');
    await p.waitForFunction(()=>document.querySelector('#buscaLotePDF .busca-status').textContent.includes('Ocorrência 1 de 2'));
    let statZip=await gZip.locator('.busca-status').textContent();assert.match(statZip,/pasta-[éä]\/relatorio.pdf/);
    await gZip.getByRole('button',{name:'Próxima ocorrência'}).click();
    const statZip2=await gZip.locator('.busca-status').textContent();assert.match(statZip2,/pasta-[éä]\/relatorio.pdf/);assert.notEqual(statZip.match(/pasta-[éä]/)[0],statZip2.match(/pasta-[éä]/)[0]);
    await p.locator('#selecaoPDF summary').click();assert.match(await p.locator('#selecaoPDF').textContent(),/pasta-é\/relatorio.pdf/);assert.match(await p.locator('#selecaoPDF').textContent(),/pasta-ä\/relatorio.pdf/);
    const pathOutput=await zipBytes('#btnZip');
    assert.deepEqual(pathOutput.map(x=>x[0]),['relatorio.txt','relatorio (2).txt']);
    assert(!JSON.stringify(pathOutput).includes('pasta-'));
    assert(await p.evaluate(()=>!JSON.stringify(Object.entries(localStorage)).includes('pasta-é')&&!JSON.stringify(Object.entries(sessionStorage)).includes('pasta-ä')));
    await p.setViewportSize({width:320,height:700});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
    await p.setViewportSize({width:390,height:844});
    await p.locator('#filaLimpar').click();
    // Unicode Path local-only preserves the catalog label and body, true conflict refused.
    const {localUnicodeZip}=require('./zip-unicode-local-fixture.cjs');
    const aliasZip=localUnicodeZip(pdf,segundoPdf);
    await p.locator('#file').setInputFiles({name:'unicode-local.zip',mimeType:'application/zip',buffer:aliasZip});
    await p.waitForFunction(()=>document.querySelectorAll('#filaLista li').length===2&&document.querySelector('#importacaoAviso').textContent.includes('1 PDF(s) identificado(s) recusado(s)'));
    const aliasQueue=await p.locator('#filaLista').textContent();assert.match(aliasQueue,/aé\.pdf/);assert.match(aliasQueue,/controle\.pdf/);assert(!aliasQueue.includes('Árvore'));
    await p.locator('#btnConverter').click();await p.locator('#batch').waitFor({state:'visible'});
    const aliasOut=await zipBytes('#btnZip');assert.deepEqual(aliasOut.map(e=>e[0]),['LEIA-ME-importacao-incompleta.txt','aé.txt','controle.txt']);
    assert.match(aliasOut[0][1],/1 PDF\(s\) identificado\(s\) recusado\(s\)/);
    assert.match(aliasOut[1][1],/Documento de teste/);assert.match(aliasOut[2][1],/segundo resultado distinto/);
    assert(!JSON.stringify(aliasOut).match(/Árvore|divergente|confirmado\.pdf|Pasta\//));
    await p.locator('#filaLimpar').click();
    // Importação de ZIP com um membro recusado; a conversão do outro é completa.
    const damaged=Buffer.from(pathArchive);damaged[30]^=1;
    await p.locator('#file').setInputFiles({name:'origem-omitida.zip',mimeType:'application/zip',buffer:damaged});
    await p.waitForFunction(()=>document.querySelectorAll('#filaLista li').length===1&&document.querySelector('#importacaoAviso').textContent.includes('1 PDF(s) identificado(s) recusado(s)'));
    await p.locator('#btnConverter').click();await p.locator('#batch').waitFor({state:'visible'});
    assert.match(await p.locator('#batchCount').textContent(),/Importação incompleta/);
    assert(!/Lote parcial/.test(await p.locator('#batchCount').textContent()));
    assert.match(await p.locator('#importacaoResultado').textContent(),/1 PDF\(s\) identificado\(s\) recusado\(s\)/);
    const singleText=await p.locator('#results pre').textContent();assert.match(singleText,/segundo resultado distinto/);
    const importZip=await zipBytes('#btnZip');assert.equal(importZip.length,2);
    assert.equal(importZip[0][0],'LEIA-ME-importacao-incompleta.txt');assert.match(importZip[0][1],/1 PDF\(s\) identificado\(s\) recusado\(s\)/);
    assert(!/pasta-|origem-omitida|quantidade de membros desconhecida/.test(importZip[0][1]));
    assert.deepEqual(importZip[1],['relatorio.txt',singleText]);
    const onlyWait=p.waitForEvent('download');await p.locator('#results article').getByRole('button',{name:/Baixar/}).click();
    const only=await onlyWait;assert.equal(fs.readFileSync(await only.path(),'utf8'),singleText);
    const joinImp=p.waitForEvent('download');await p.locator('#btnJoin').click();
    const jImp=await joinImp;assert.equal(jImp.suggestedFilename(),'documentos-juntos-importacao-incompleta.txt');
    assert(fs.readFileSync(await jImp.path(),'utf8').endsWith(singleText));
    // Nova tentativa de importação não muda retroativamente o snapshot anterior.
    await p.locator('#file').setInputFiles({name:'nao-lido.zip',mimeType:'application/zip',buffer:Buffer.from('catalogo incerto')});
    await p.waitForFunction(()=>document.querySelector('#importacaoAviso').textContent.includes('quantidade de membros desconhecida'));
    assert(!/sem catálogo confirmado/.test(await p.locator('#importacaoResultado').textContent()));
    assert.deepEqual(await zipBytes('#btnZip'),importZip);
    await p.locator('#btnConverter').click();await p.locator('#batch').waitFor({state:'visible'});
    const snapshotUpdated=await zipBytes('#btnZip');
    assert.match(snapshotUpdated[0][1],/1 ZIP\(s\) sem catálogo confirmado \(quantidade de membros desconhecida\)/);
    assert.match(snapshotUpdated[0][1],/1 PDF\(s\) identificado\(s\) recusado\(s\)/);
    await p.locator('#filaLimpar').click();assert(await p.locator('#importacaoAviso').isHidden());assert(await p.locator('#importacaoResultado').isHidden());
    // Catálogo incerto junto com PDF direto: desconhecido não vira contagem de PDF.
    await p.locator('#file').setInputFiles([{name:'arquivo-ignorado.zip',mimeType:'application/zip',buffer:Buffer.from('zip inválido')},{name:'direto.pdf',mimeType:'application/pdf',buffer:pdf}]);
    await p.waitForFunction(()=>document.querySelectorAll('#filaLista li').length===1);
    await p.locator('#btnConverter').click();await p.locator('#batch').waitFor({state:'visible'});
    const unknownZip=await zipBytes('#btnZip');assert.equal(unknownZip.length,2);
    assert.match(unknownZip[0][1],/quantidade de membros desconhecida/);
    assert(!/PDF\(s\) identificado\(s\) recusado|arquivo-ignorado/.test(unknownZip[0][1]));
    await p.locator('#filaLimpar').click();
    // Importação, conversão e seleção são três dimensões independentes.
    await p.locator('#file').setInputFiles([{name:'origem-omitida.zip',mimeType:'application/zip',buffer:damaged},{name:'direto.pdf',mimeType:'application/pdf',buffer:pdf},{name:'falhou-conversao.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4 truncado')}]);
    await p.waitForFunction(()=>document.querySelectorAll('#filaLista li').length===3);
    await p.locator('#btnConverter').click();await p.locator('#batch').waitFor({state:'visible'});
    assert.match(await p.locator('#batchCount').textContent(),/Importação incompleta · Lote parcial/);
    await p.locator('#selecaoPDF summary').click();await p.locator('#selecaoPDF').getByRole('checkbox').first().uncheck();
    const triZip=await zipBytes('#btnZip');
    assert.deepEqual(triZip.map(x=>x[0]),['LEIA-ME-selecao.txt','LEIA-ME-importacao-incompleta.txt','LEIA-ME-lote-parcial.txt','direto.txt']);
    assert.match(triZip[0][1],/1 de 2 resultados convertidos/);
    assert.match(triZip[1][1],/1 PDF\(s\) identificado\(s\) recusado\(s\)/);
    assert.match(triZip[2][1],/2 arquivo\(s\) com resultado de 3 selecionado/);
    assert(!JSON.stringify(triZip.slice(0,3)).match(/pasta-|origem-omitida|falhou-conversao/));
    assert(await p.evaluate(()=>!JSON.stringify(Object.entries(localStorage)).includes('importacao-incompleta')));
    await p.locator('#filaLimpar').click();
    await p.locator('input[name=fmt][value=md]').check();

    await p.locator('#optPages').check();assert(await p.locator('#optOcrMisto').isDisabled());await p.locator('#optOcr').check();
    assert(!await p.locator('#optOcrMisto').isDisabled());await p.locator('#optOcrMisto').check();await p.locator('#pages').fill('3');
    await p.locator('#blocos').selectOption('8000');await p.locator('#optHifens').selectOption('heuristico');
    const settings=await p.evaluate(()=>JSON.parse(localStorage.getItem('pdfia.pdfOpcoes')));
    assert.equal(settings.formato,'md');assert.equal(settings.blocos,8000);assert.equal(settings.hifens,'heuristico');
    assert.equal(settings.optPages,true);assert(!('ocr' in settings));assert(!('ocrMisto' in settings));assert(!('pages' in settings));
    assert(!JSON.stringify(settings).includes('teste.pdf'));
    await p.reload();assert(await p.locator('input[name=fmt][value=md]').isChecked());assert.equal(await p.locator('#optHifens').inputValue(),'heuristico');
    assert(await p.locator('#optPages').isChecked());assert(!(await p.locator('#optOcr').isChecked()));assert(!(await p.locator('#optOcrMisto').isChecked()));assert(await p.locator('#optOcrMisto').isDisabled());
    assert.equal(await p.locator('#pages').inputValue(),'');assert.equal(await p.locator('#filaLista li').count(),0);
    await p.locator('#pdfPadrao').click();
    assert(await p.locator('input[name=fmt][value=txt]').isChecked());
    assert(!(await p.locator('#optPages').isChecked()));assert.equal(await p.locator('#blocos').inputValue(),'0');assert.equal(await p.locator('#optHifens').inputValue(),'conservador');
    await p.locator('#file').setInputFiles({name:'longo.pdf',mimeType:'application/pdf',buffer:multipage});
    assert((await p.locator('#filaLista .fila-x').first().boundingBox()).width>=44);
    await p.setViewportSize({width:320,height:700});
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
    await p.evaluate(()=>{
      const el=document.querySelector('#progressText'),obs=new MutationObserver(()=>{
        if(el.textContent.includes('página 1 (')){obs.disconnect();document.querySelector('#btnCancel').click();}
      });obs.observe(el,{childList:true,characterData:true,subtree:true});
    });
    await p.locator('#btnConverter').click();
    await p.waitForFunction(()=>document.querySelector('#results').textContent.includes('Conversão cancelada'));
    assert.match(await p.locator('#results').textContent(),/longo-parcial.txt/);
    assert.match(await p.locator('#results').textContent(),/Conversão interrompida/);
    assert.match(await p.locator('#results article pre').textContent(),/Pagina ficticia 1/);
    assert(!/Pagina ficticia 12/.test(await p.locator('#results article pre').textContent()));
    const cancelText=await p.locator('#results article pre').textContent();
    assert.match(cancelText,/\[NOTA DO PDF → IA/);
    assert.match(cancelText,/Conversão interrompida antes de processar/);
    const cancelDl=p.waitForEvent('download');
    await p.locator('#results article').filter({has:p.locator('pre')}).getByRole('button',{name:/Baixar/}).click();
    const cancelFile=await cancelDl;
    assert.equal(cancelFile.suggestedFilename(),'longo-parcial.txt');
    assert.equal(fs.readFileSync(await cancelFile.path(),'utf8'),cancelText);
    await p.locator('#file').setInputFiles({name:'invalido.zip',mimeType:'application/zip',buffer:Buffer.from('nao e zip')});
    await p.waitForFunction(()=>document.querySelector('#results').textContent.includes('ZIP válido'));
    assert.match(await p.locator('#results').textContent(),/longo-parcial.txt/);
    await p.locator('#filaLimpar').click();
    // Catálogo válido, um cabeçalho local divergente: somente membro íntegro entra.
    const badZip=Buffer.from(await p.evaluate(async()=>Array.from(new Uint8Array(await(await MakeZip.makeZip([{name:'ruim.pdf',text:'%PDF-1.4 inválido'},{name:'bom.pdf',text:'%PDF-1.4 controle'}])).arrayBuffer()))));
    badZip[30]^=1;
    await p.locator('#file').setInputFiles({name:'parcial-zip.zip',mimeType:'application/zip',buffer:badZip});
    await p.waitForFunction(()=>document.querySelector('#results').textContent.includes('nome divergente no cabeçalho local'));
    assert.equal(await p.locator('#filaLista li').count(),1);
    assert.match(await p.locator('#filaLista').textContent(),/bom.pdf/);
    assert(!/ruim.pdf/.test(await p.locator('#filaLista').textContent()));
    await p.locator('#filaLimpar').click();
    const catZip=Buffer.from(badZip);catZip.writeUInt32LE(1,catZip.length-22+12);
    await p.locator('#file').setInputFiles({name:'catalogo-invalido.zip',mimeType:'application/zip',buffer:catZip});
    await p.waitForFunction(()=>document.querySelector('#results').textContent.includes('catálogo ZIP truncado, tamanho ou contagem inválida'));
    assert.equal(await p.locator('#filaLista li').count(),0);
    assert(await p.locator('#filaLimpar').isHidden());
    const zip=await makeStoredZip(Array.from({length:6},()=>pdf));
    await p.evaluate(()=>{
      const el=document.querySelector('#progressText'),obs=new MutationObserver(()=>{
        if(el.textContent.includes('Tirando do zip: p1.pdf')){obs.disconnect();document.querySelector('#btnCancel').click();}
      });obs.observe(el,{childList:true,characterData:true,subtree:true});
    });
    await p.locator('#file').setInputFiles({name:'lote.zip',mimeType:'application/zip',buffer:zip});
    await p.waitForFunction(()=>document.querySelector('#results').textContent.includes('Importação interrompida'));
    const quantidade=await p.locator('#filaLista li').count();assert(quantidade>=1&&quantidade<6);
    assert((await p.locator('#importacaoAviso').textContent()).includes((6-quantidade)+' PDF(s) identificado(s) não processado(s)'));
    await p.locator('#btnConverter').click();await p.locator('#batch').waitFor({state:'visible'});
    const cancelledImport=await zipBytes('#btnZip');
    assert.equal(cancelledImport.length,quantidade+1);
    assert(cancelledImport[0][1].includes((6-quantidade)+' PDF(s) identificado(s) não processado(s)'));
    assert.match(cancelledImport[0][1],/quantidade de membros desconhecida/);
    assert(!/PDF\(s\) identificado\(s\) recusado/.test(cancelledImport[0][1]));
    await p.locator('#filaLimpar').click();assert(await p.locator('#importacaoAviso').isHidden());
    await p.setViewportSize({width:390,height:844});
    await p.locator('#file').setInputFiles({name:'colunas.pdf',mimeType:'application/pdf',buffer:colpdf});
    await p.locator('#optColunas').check();
    await p.locator('#btnConverter').click();
    await p.locator('#results article pre').waitFor();
    const coltext=await p.locator('#results article pre').textContent();
    assert(coltext.indexOf('Linha cinco da coluna esquerda')<coltext.indexOf('Frase um da coluna direita'));
    assert.match(await p.locator('#results').textContent(),/1 zona\(s\) de duas colunas/);
    await p.locator('#filaLimpar').click();
    const protegidos=JSON.parse(fs.readFileSync(path.join(root,'tests/protegidos.json'),'utf8'));
    await p.locator('#file').setInputFiles([
      {name:'senha.pdf',mimeType:'application/pdf',buffer:Buffer.from(protegidos.rc4,'base64')},
      {name:'aes.pdf',mimeType:'application/pdf',buffer:Buffer.from(protegidos.aes256,'base64')},
      {name:'truncado.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4\ntruncado')},
      {name:'bom.pdf',mimeType:'application/pdf',buffer:pdf}
    ]);
    await p.locator('#btnConverter').click();
    await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelector('#results').textContent.includes('bom.txt'));
    const alertas=await p.locator('#results').textContent();
    assert.match(alertas,/não solicita nem tenta descobrir senhas/);
    assert.match(alertas,/AES-256 não suportada/);
    assert.match(alertas,/Não foi possível confirmar o índice e o catálogo atuais/);
    assert.match(alertas,/Documento de teste/);
    assert.equal(await p.locator('#results article pre').count(),1);
    await p.locator('#filaLimpar').click();
    // Dois PDFs válidos e um truncado: grupo exportado explicitamente parcial.
    await p.locator('#file').setInputFiles([
      {name:'valido1.pdf',mimeType:'application/pdf',buffer:pdf},
      {name:'valido2.pdf',mimeType:'application/pdf',buffer:pdf},
      {name:'truncado.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4\ntruncado')}
    ]);
    await p.locator('#btnConverter').click();await p.waitForFunction(()=>document.querySelector('#progress').hidden&&!document.querySelector('#batch').hidden);
    assert.match(await p.locator('#batchCount').textContent(),/Lote parcial/);
    const lotePDFWait=p.waitForEvent('download');await p.locator('#btnZip').click();
    const lotePDF=await lotePDFWait;assert.match(lotePDF.suggestedFilename(),/pdf-convertidos-parcial-/);
    const componentes=await p.evaluate(async bytes=>{
      const u=new Uint8Array(bytes);return Promise.all(ReadZip.listar(u).map(async i=>({nome:i.nome,texto:new TextDecoder().decode(await ReadZip.extrair(u,i))})));
    },Array.from(fs.readFileSync(await lotePDF.path())));
    assert.equal(componentes.length,3);
    assert.match(componentes.find(i=>i.nome==='LEIA-ME-lote-parcial.txt').texto,/2 arquivo\(s\) com resultado de 3 selecionado/);
    assert(componentes.filter(i=>i.nome!=='LEIA-ME-lote-parcial.txt').every(i=>i.texto===semFaixa));
    const lotJoinPDF=p.waitForEvent('download');await p.locator('#btnJoin').click();
    const loteJunto=await lotJoinPDF;assert.equal(loteJunto.suggestedFilename(),'documentos-juntos-parcial.txt');
    assert.match(fs.readFileSync(await loteJunto.path(),'utf8'),/lote parcial/);
    await p.locator('#selecaoPDF summary').click();
    await p.locator('#selecaoPDF').getByRole('checkbox').first().uncheck();
    const parcialFiltrado=await zipBytes('#btnZip');
    assert.equal(parcialFiltrado.length,3);
    const parcialFiltradoTxt=JSON.stringify(parcialFiltrado);
    assert(parcialFiltradoTxt.includes('1 de 2 resultados convertidos'));
    assert(parcialFiltradoTxt.includes('2 de 3 arquivos com resultado'));
    assert(!parcialFiltradoTxt.includes('valido1'));
    assert(parcialFiltrado.some(x=>x[0]==='valido2.txt'&&x[1]===semFaixa));

    await p.locator('#filaLimpar').click();
    // CMap sintético: preservação de Unicode explícito, ausência marcada no TXT/MD.
    const {cmapPDF,fontPDF,encodedPDF,unicodeCMapPDF,esperado}=require('./cmap-fixture.cjs');
    await p.locator('#file').setInputFiles({name:'cmap.pdf',mimeType:'application/pdf',buffer:cmapPDF()});
    await p.locator('#btnConverter').click();await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelector('#results pre'));
    assert.equal(await p.locator('#results pre').textContent(),esperado);
    await p.locator('#filaLimpar').click();
    await p.locator('input[name=fmt][value=md]').check();
    await p.locator('#file').setInputFiles({name:'sem-mapa.pdf',mimeType:'application/pdf',buffer:cmapPDF('41810542810A')});
    await p.locator('#btnConverter').click();await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelector('#results pre'));
    const mapaParcial=await p.locator('#results pre').textContent();
    assert.match(mapaParcial,/^A�B�/);
    assert.match(mapaParcial,/2 código\(s\) de fonte sem mapeamento Unicode confiável/);
    const cmapDl=p.waitForEvent('download');await p.locator('#results article').getByRole('button',{name:/Baixar/}).click();
    const cmapOut=await cmapDl;assert.equal(cmapOut.suggestedFilename(),'sem-mapa-parcial.md');
    assert.equal(fs.readFileSync(await cmapOut.path(),'utf8'),mapaParcial);
    await p.locator('#filaLimpar').click();
    await p.locator('input[name=fmt][value=txt]').check();
    await p.locator('#file').setInputFiles({name:'cid-remapeado.pdf',mimeType:'application/pdf',buffer:fontPDF({remap:true})});
    await p.locator('#btnConverter').click();await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelector('#results pre'));
    const cidTexto=await p.locator('#results pre').textContent();
    assert.match(cidTexto,/^B\n\n\[NOTA/);
    assert.match(cidTexto,/mapa de glifos da própria fonte, sem ToUnicode/);
    assert.equal(await p.locator('#results .fname').textContent(),'cid-remapeado.txt');
    await p.locator('#filaLimpar').click();
    await p.locator('#file').setInputFiles({name:'macroman.pdf',mimeType:'application/pdf',buffer:encodedPDF('8E8D87DB','/MacRomanEncoding')});
    await p.locator('#btnConverter').click();await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelector('#results pre'));
    assert.equal(await p.locator('#results pre').textContent(),'éçá¤');
    const macDl=p.waitForEvent('download');await p.locator('#results article').getByRole('button',{name:/Baixar/}).click();
    const macOut=await macDl;assert.equal(macOut.suggestedFilename(),'macroman.txt');
    assert.equal(fs.readFileSync(await macOut.path(),'utf8'),'éçá¤');
    await p.locator('#filaLimpar').click();
    await p.locator('input[name=fmt][value=md]').check();
    await p.locator('#file').setInputFiles({name:'encoding-incerto.pdf',mimeType:'application/pdf',buffer:encodedPDF('4142','<< /BaseEncoding /MacRomanEncoding /Differences [65 /UnknownGlyph] >>')});
    await p.locator('#btnConverter').click();await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelector('#results pre'));
    const encTexto=await p.locator('#results pre').textContent();
    assert.match(encTexto,/^�B/);assert.match(encTexto,/1 código\(s\) de fonte sem mapeamento Unicode confiável/);
    const encDl=p.waitForEvent('download');await p.locator('#results article').getByRole('button',{name:/Baixar/}).click();
    const encOut=await encDl;assert.equal(encOut.suggestedFilename(),'encoding-incerto-parcial.md');
    assert.equal(fs.readFileSync(await encOut.path(),'utf8'),encTexto);
    await p.locator('#filaLimpar').click();
    await p.locator('input[name=fmt][value=txt]').check();
    await p.locator('#file').setInputFiles({name:'unicode-cjk.pdf',mimeType:'application/pdf',buffer:unicodeCMapPDF('4E2DD840DC210041','UniCNS-UTF16-H')});
    await p.locator('#btnConverter').click();await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelector('#results pre'));
    const unicodeTexto=await p.locator('#results pre').textContent();
    assert.match(unicodeTexto,/^中𠀡A\n\n\[NOTA/);assert.match(unicodeTexto,/encoding Unicode predefinido/);
    const uniDl=p.waitForEvent('download');await p.locator('#results article').getByRole('button',{name:/Baixar/}).click();
    const uniOut=await uniDl;assert.equal(uniOut.suggestedFilename(),'unicode-cjk.txt');
    assert.equal(fs.readFileSync(await uniOut.path(),'utf8'),unicodeTexto);
    await p.locator('#filaLimpar').click();
    await p.locator('input[name=fmt][value=md]').check();
    await p.locator('#file').setInputFiles({name:'cmap-desconhecido.pdf',mimeType:'application/pdf',buffer:unicodeCMapPDF('00410042','Untrusted-UCS2-H')});
    await p.locator('#btnConverter').click();await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelector('#results pre'));
    const unknownCMap=await p.locator('#results pre').textContent();
    assert.match(unknownCMap,/^��/);assert.match(unknownCMap,/2 código\(s\) de fonte sem mapeamento Unicode confiável/);
    const unknownDl=p.waitForEvent('download');await p.locator('#results article').getByRole('button',{name:/Baixar/}).click();
    const unknownOut=await unknownDl;assert.equal(unknownOut.suggestedFilename(),'cmap-desconhecido-parcial.md');
    assert.equal(fs.readFileSync(await unknownOut.path(),'utf8'),unknownCMap);
    await p.locator('#filaLimpar').click();
    await p.locator('input[name=fmt][value=txt]').check();
    // Form XObjects invocados devem aparecer no download, em ordem geométrica.
    const {formsPDF,cyclePDF}=require('./forms-fixture.cjs');
    await p.locator('#optColunas').uncheck();
    await p.locator('#file').setInputFiles({name:'formularios.pdf',mimeType:'application/pdf',buffer:formsPDF()});
    await p.locator('#btnConverter').click();await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelector('#results pre'));
    const formTexto=await p.locator('#results pre').textContent();
    assert.equal(formTexto,'Cabecalho A\nTexto do formulario B\nTexto interno C\nTexto do formulario B\nTexto interno C\nRecurso herdado A\nRodape A');
    const formDl=p.waitForEvent('download');await p.locator('#results article').getByRole('button',{name:/Baixar/}).click();
    const formOut=await formDl;assert.equal(formOut.suggestedFilename(),'formularios.txt');
    assert.equal(fs.readFileSync(await formOut.path(),'utf8'),formTexto);
    await p.locator('#filaLimpar').click();
    await p.locator('input[name=fmt][value=md]').check();
    await p.locator('#file').setInputFiles({name:'ciclo-form.pdf',mimeType:'application/pdf',buffer:cyclePDF()});
    await p.locator('#btnConverter').click();await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelector('#results pre'));
    const cicloTexto=await p.locator('#results pre').textContent();
    assert.match(cicloTexto,/Antes do ciclo/);assert.match(cicloTexto,/Depois do ciclo/);assert.match(cicloTexto,/Fim da pagina/);
    assert.match(cicloTexto,/Ciclo de formulário XObject interrompido/);
    assert.match(cicloTexto,/Fluxo de formulário XObject ilegível/);
    assert.match(cicloTexto,/XObject referenciado não pôde ser localizado/);
    const cicloDl=p.waitForEvent('download');await p.locator('#results article').getByRole('button',{name:/Baixar/}).click();
    const cicloOut=await cicloDl;assert.equal(cicloOut.suggestedFilename(),'ciclo-form-parcial.md');
    assert.equal(fs.readFileSync(await cicloOut.path(),'utf8'),cicloTexto);
    await p.locator('#filaLimpar').click();
    await p.locator('input[name=fmt][value=txt]').check();
    // Hífen conservador padrão e texto sem limpeza: PDF técnico fictício.
    const {hifensPDF,original:hOriginal}=require('./hifens-fixture.cjs');
    await p.locator('#pdfPadrao').click();
    await p.locator('#file').setInputFiles({name:'hifens.pdf',mimeType:'application/pdf',buffer:hifensPDF()});
    await p.locator('#btnConverter').click();await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelector('#results pre'));
    let hText=await p.locator('#results pre').textContent();
    assert.match(hText,/ar-condicionado/);assert.match(hText,/vídeo-porteiro/);assert.match(hText,/guarda-chuva/);assert.match(hText,/cons-trução/);assert.match(hText,/construção/);
    assert(!/arcondicionado|vídeoporteiro|guardachuva/.test(hText));
    assert.match(hText,/220-\n240 V/);assert.match(hText,/GZ-\n4/);assert.match(hText,/manual-\ncapítulo/);assert.match(hText,/fim-\n\nseguinte/);
    assert.match(hText,/Hífens visíveis preservados em 4 quebra/);
    await p.locator('input[name=fmt][value=md]').check();await p.locator('#btnConverter').click();
    await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelector('#results pre'));
    const hMd=await p.locator('#results pre').textContent();
    assert.match(hMd,/ar-condicionado vídeo-porteiro cons-trução construção guarda-chuva/);
    assert.match(hMd,/manual-\ncapítulo/);assert.match(hMd,/220-\n240 V/);
    await p.locator('input[name=fmt][value=txt]').check();await p.locator('#optHifens').selectOption('heuristico');
    await p.locator('#btnConverter').click();await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelector('#results pre'));
    hText=await p.locator('#results pre').textContent();assert.match(hText,/arcondicionado/);assert.match(hText,/vídeoporteiro/);
    assert.match(hText,/4 hífen\(s\) visível\(is\) removido\(s\) pela heurística escolhida/);
    assert.match(hText,/manual-\ncapítulo/);assert.match(hText,/220-\n240 V/);
    await p.locator('#pdfSemLimpeza').click();assert.equal(await p.locator('#optHifens').inputValue(),'original');
    assert(!await p.locator('#optParas').isChecked());assert(!await p.locator('#optTrim').isChecked());assert(!await p.locator('#optBordas').isChecked());
    await p.locator('#btnConverter').click();await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelector('#results pre'));
    const hPreservado=await p.locator('#results pre').textContent();assert.equal(hPreservado,hOriginal);
    const hDl=p.waitForEvent('download');await p.locator('#results article').getByRole('button',{name:/Baixar/}).click();
    const hOut=await hDl;assert.equal(fs.readFileSync(await hOut.path(),'utf8'),hOriginal);
    await p.locator('#filaLimpar').click();await p.locator('#pdfPadrao').click();
    // PDF literal sintético: nenhuma consulta aos endereços, mesmo no Markdown.
    const markup='<img src="https://example.invalid/fixture.png"> ![figura](https://example.invalid/fixture.png)';
    const markupPdf=encodedPDF(Buffer.from(markup,'ascii').toString('hex'),'/WinAnsiEncoding');
    const externas=[];p.on('request',r=>{if(r.url().includes('example.invalid'))externas.push(r.url());});
    await p.locator('#file').setInputFiles({name:'markup.pdf',mimeType:'application/pdf',buffer:markupPdf});
    await p.locator('input[name=fmt][value=md]').check();
    await p.locator('#btnConverter').click();await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelector('#results pre'));
    const markupMd=await p.locator('#results pre').textContent();
    const renderer=require('markdown-it')({html:true,linkify:true});
    const renderMarkup=renderer.render(markupMd);
    assert(!/<(?:img|a|iframe|script)\b/i.test(renderMarkup));assert.match(renderMarkup,/&lt;img/);
    const markupDl=p.waitForEvent('download');await p.locator('#results article').getByRole('button',{name:/Baixar/}).click();
    const markupOut=await markupDl;assert.equal(markupOut.suggestedFilename(),'markup.md');
    assert.equal(fs.readFileSync(await markupOut.path(),'utf8'),markupMd);
    await p.locator('#pdfSemLimpeza').click();await p.locator('#btnConverter').click();
    await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelector('#results pre'));
    const markupTxt=await p.locator('#results pre').textContent();assert.equal(markupTxt,markup);
    const markupRawDl=p.waitForEvent('download');await p.locator('#results article').getByRole('button',{name:/Baixar/}).click();
    const markupRawOut=await markupRawDl;assert.equal(markupRawOut.suggestedFilename(),'markup.txt');
    assert.equal(fs.readFileSync(await markupRawOut.path(),'utf8'),markup);
    assert.equal(externas.length,0);
    await p.locator('#filaLimpar').click();await p.locator('#pdfPadrao').click();
    // Redact explícito: omitir a página inteira sem reconhecimento ou export do texto.
    const {redactPDF}=require('./images-fixture.cjs');
    await p.evaluate(()=>{
      window.redactOcrCalls=[];const original=PDFText.openImages;
      PDFText.openImages=async function(...a){window.redactOcrCalls.push('open');const d=await original(...a),page=d.page;
        d.page=async function(n,...o){window.redactOcrCalls.push(n);return page(n,...o);};return d;};
      window.restoreRedactOcr=()=>{PDFText.openImages=original;};
    });
    await p.locator('#pdfSemLimpeza').click();
    await p.locator('#optOcr').check();await p.locator('#optOcrMisto').check();
    await p.locator('#file').setInputFiles({name:'ocultacao.pdf',mimeType:'application/pdf',buffer:redactPDF('ref',true)});
    await p.locator('#btnConverter').click();await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelector('#results pre'));
    const bloqueio=await p.locator('#results pre').textContent();
    assert.match(bloqueio,/Páginas omitidas integralmente.*: 1\./);assert.match(bloqueio,/não verifica anonimização/);
    assert(!bloqueio.includes('MARCADOR FICTICIO'));assert.deepEqual(await p.evaluate(()=>window.redactOcrCalls),[]);
    const redRawDl=p.waitForEvent('download');await p.locator('#results article').getByRole('button',{name:/Baixar/}).click();
    const redRawOut=await redRawDl;assert.equal(redRawOut.suggestedFilename(),'ocultacao-parcial.txt');
    assert.equal(fs.readFileSync(await redRawOut.path(),'utf8'),bloqueio);
    await p.locator('#filaLimpar').click();
    await p.locator('input[name=fmt][value=md]').check();
    await p.locator('#file').setInputFiles({name:'duas-paginas.pdf',mimeType:'application/pdf',buffer:redactPDF('arrayRef')});
    await p.locator('#btnConverter').click();await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelector('#results pre'));
    const parcialRedact=await p.locator('#results pre').textContent();
    assert.match(parcialRedact,/Pagina de controle sem anotacao, texto publico ficticio/);
    assert.match(parcialRedact,/Páginas omitidas integralmente.*: 1\./);assert(!parcialRedact.includes('MARCADOR FICTICIO'));
    assert.deepEqual(await p.evaluate(()=>window.redactOcrCalls),['open',2]);
    const redMdDl=p.waitForEvent('download');await p.locator('#results article').getByRole('button',{name:/Baixar/}).click();
    const redMdOut=await redMdDl;assert.equal(redMdOut.suggestedFilename(),'duas-paginas-parcial.md');
    assert.equal(fs.readFileSync(await redMdOut.path(),'utf8'),parcialRedact);
    await p.evaluate(()=>window.restoreRedactOcr());
    await p.locator('#filaLimpar').click();await p.locator('#pdfPadrao').click();
    // OCG explícita: nenhum marcador oculto, nem OCR da página incerta.
    const {ocgPDF,literal:ocgHidden,normal:ocgNormal,invisible:ocgInvisible}=require('./ocg-fixture.cjs');
    await p.evaluate(()=>{window.ocgOcrCalls=[];const orig=PDFText.openImages;PDFText.openImages=async function(...a){window.ocgOcrCalls.push('open');const d=await orig(...a),get=d.page;d.page=async function(n,...b){window.ocgOcrCalls.push(n);return get(n,...b);};return d;};window.restoreOcg=()=>{PDFText.openImages=orig;};});
    await p.locator('#pdfSemLimpeza').click();await p.locator('#optOcr').check();await p.locator('#optOcrMisto').check();
    await p.locator('#pages').fill('1');
    await p.locator('#file').setInputFiles({name:'camadas.pdf',mimeType:'application/pdf',buffer:ocgPDF({base:'OFF'})});
    await p.locator('#btnConverter').click();await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelector('#results pre'));
    const ocgOnly=await p.locator('#results pre').textContent();
    assert.match(ocgOnly,/Páginas omitidas por camada opcional.*: 1\./);
    assert(!ocgOnly.includes(ocgHidden));assert.deepEqual(await p.evaluate(()=>window.ocgOcrCalls),[]);
    await p.evaluate(()=>window.restoreOcg());
    await p.locator('#optOcr').uncheck();await p.locator('#pages').fill('');
    await p.locator('#btnConverter').click();await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelector('#results pre'));
    const ocgAll=await p.locator('#results pre').textContent();
    assert(ocgAll.includes(ocgNormal));assert(ocgAll.includes(ocgInvisible));
    assert.match(ocgAll,/Páginas omitidas por camada opcional.*: 1, 3–6, 9–10/);
    assert(!ocgAll.includes(ocgHidden));
    await p.locator('#results .busca-resultado summary').click();
    const ocgSearch=p.locator('#results').getByRole('searchbox',{name:'Palavra ou frase'});
    await ocgSearch.fill(ocgHidden);await ocgSearch.press('Enter');
    await p.waitForFunction(()=>document.querySelector('#results .busca-status').textContent.includes('Nenhuma ocorrência'));
    const ocgDl=p.waitForEvent('download');await p.locator('#results article').getByRole('button',{name:/Baixar/}).click();
    const ocgFile=await ocgDl;assert.equal(ocgFile.suggestedFilename(),'camadas-parcial.txt');assert.equal(fs.readFileSync(await ocgFile.path(),'utf8'),ocgAll);
    await p.locator('#filaLimpar').click();await p.locator('#pdfPadrao').click();
    // Rotate herdado: mesma leitura visual de três PDFs sintéticos.
    const {rotationPDF}=require('./rotate-fixture.cjs');
    await p.locator('#pdfSemLimpeza').click();
    await p.locator('#file').setInputFiles([90,180,270].map(giro=>({name:'giro-'+giro+'.pdf',mimeType:'application/pdf',buffer:rotationPDF(giro,{crop:giro===270,form:giro===180})})));
    await p.locator('#btnConverter').click();await p.locator('#batch').waitFor({state:'visible'});
    const rotatedBodies=await p.locator('#results pre').allTextContents();
    assert.equal(rotatedBodies.length,3);assert(rotatedBodies.every(t=>t==='ALFA BETA\nSEGUNDA LINHA'));
    assert(!/Lote parcial/.test(await p.locator('#batchCount').textContent()));
    const rotateZip=await zipBytes('#btnZip');assert.deepEqual(rotateZip.map(e=>e[1]),rotatedBodies);
    await p.locator('#filaLimpar').click();await p.locator('#pdfPadrao').click();
    // Orientação não horizontal após Rotate: sem adivinhar uma ordem visual.
    await p.locator('#optColunas').check();
    await p.locator('#file').setInputFiles({name:'giro-ambiguo.pdf',mimeType:'application/pdf',buffer:rotationPDF(90,{ambiguous:true})});
    await p.locator('#btnConverter').click();await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelector('#results pre'));
    const flowText=await p.locator('#results pre').textContent();
    assert(flowText.startsWith('SEGUNDA LINHA\nBETA\nALFA'));
    assert.match(flowText,/Páginas com rotação\/orientação visual não confirmada: 1/);
    assert.match(flowText,/ordem do fluxo/);
    await p.locator('input[name=fmt][value=md]').check();
    await p.locator('#btnConverter').click();await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelector('#results pre'));
    const flowMD=await p.locator('#results pre').textContent();assert(flowMD.startsWith('SEGUNDA LINHA\nBETA\nALFA'));
    assert.match(flowMD,/ordem do fluxo/);
    const flowDownload=p.waitForEvent('download');await p.locator('#results article').getByRole('button',{name:/Baixar/}).click();
    const flowFile=await flowDownload;assert.equal(flowFile.suggestedFilename(),'giro-ambiguo-parcial.md');
    assert.equal(fs.readFileSync(await flowFile.path(),'utf8'),flowMD);
    await p.locator('#filaLimpar').click();await p.locator('#pdfPadrao').click();
    // Avanço horizontal confirmado: 9 falhas V56 + 2 controles, sem ortografia.
    const {spacingPDF,cases:spacingCases}=require('./spacing-fixture.cjs');
    const spacingModes=Object.keys(spacingCases);
    await p.locator('#pdfSemLimpeza').click();
    await p.locator('#file').setInputFiles(spacingModes.map(m=>({name:m+'.pdf',mimeType:'application/pdf',buffer:spacingPDF(m)})));
    await p.locator('#btnConverter').click();await p.locator('#batch').waitFor({state:'visible'});
    const spacingBodies=await p.locator('#results pre').allTextContents();
    assert.deepEqual(spacingBodies,spacingModes.map(m=>spacingCases[m].expected));
    assert(!/Lote parcial/.test(await p.locator('#batchCount').textContent()));
    const spacingZip=await zipBytes('#btnZip');assert.deepEqual(spacingZip.map(x=>x[1]),spacingBodies);
    await p.locator('input[name=fmt][value=md]').check();await p.locator('#btnConverter').click();await p.locator('#batch').waitFor({state:'visible'});
    const spacingMD=await p.locator('#results pre').allTextContents();
    assert.deepEqual(spacingMD.map(t=>t.trimEnd()),spacingBodies);
    await p.setViewportSize({width:320,height:700});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
    await p.setViewportSize({width:390,height:844});
    await p.locator('#filaLimpar').click();await p.locator('#pdfPadrao').click();
    // CropBox reduzido: verificar métricas antes de texto e não usar OCR como atalho.
    const {cropPDF,marker:cropMarker,inside:cropInside,ocr:cropOcr}=require('./crop-fixture.cjs');
    await p.evaluate(()=>{window.cropOcrCalls=[];const native=PDFText.openImages;PDFText.openImages=async function(...a){window.cropOcrCalls.push('open');const d=await native(...a),get=d.page;d.page=async function(n,...v){window.cropOcrCalls.push(n);return get(n,...v);};return d;};window.restoreCropOcr=()=>PDFText.openImages=native;});
    await p.locator('#pdfSemLimpeza').click();await p.locator('#optOcr').check();await p.locator('#optOcrMisto').check();await p.locator('#pages').fill('1');
    await p.locator('#file').setInputFiles({name:'recorte.pdf',mimeType:'application/pdf',buffer:cropPDF('twoPages')});
    await p.locator('#btnConverter').click();await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelector('#results pre'));
    const cropOnly=await p.locator('#results pre').textContent();assert.match(cropOnly,/Páginas omitidas por CropBox reduzido ou inválido.*: 1/);
    assert(!cropOnly.includes(cropMarker));assert(!cropOnly.includes(cropInside));
    assert.deepEqual(await p.evaluate(()=>window.cropOcrCalls),[]);
    await p.evaluate(()=>window.restoreCropOcr());await p.locator('#optOcr').uncheck();await p.locator('#pages').fill('');
    await p.locator('#btnConverter').click();await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelector('#results pre'));
    const bothCrop=await p.locator('#results pre').textContent();
    assert(bothCrop.includes(cropInside));assert(!bothCrop.includes(cropMarker));
    assert.match(bothCrop,/Páginas omitidas por CropBox reduzido ou inválido.*: 1/);
    await p.locator('#results .busca-resultado summary').click();
    const cropBusca=p.locator('#results').getByRole('searchbox',{name:'Palavra ou frase'});
    await cropBusca.fill(cropMarker);await cropBusca.press('Enter');
    await p.waitForFunction(()=>document.querySelector('#results .busca-status').textContent.includes('Nenhuma ocorrência'));
    const cropDl=p.waitForEvent('download');await p.locator('#results article').getByRole('button',{name:/Baixar/}).click();
    const cropFile=await cropDl;assert.equal(cropFile.suggestedFilename(),'recorte-parcial.txt');assert.equal(fs.readFileSync(await cropFile.path(),'utf8'),bothCrop);
    await p.locator('#filaLimpar').click();
    const cropModes=['inside','invisible','cidInside','crossing','missingBBox','missingWidths'];
    await p.locator('#file').setInputFiles(cropModes.map(m=>({name:'crop-'+m+'.pdf',mimeType:'application/pdf',buffer:cropPDF(m)})));
    await p.locator('#btnConverter').click();await p.locator('#batch').waitFor({state:'visible'});
    const cropBodies=await p.locator('#results pre').allTextContents();assert.equal(cropBodies.length,6);
    assert.deepEqual(cropBodies.slice(0,3),[cropInside,cropOcr,'AB']);
    assert(cropBodies.slice(3).every(t=>/Páginas omitidas por CropBox/.test(t)&&!t.includes(cropMarker)));
    const cropZip=await zipBytes('#btnZip');assert.equal(cropZip.length,7);
    assert(!JSON.stringify(cropZip).includes(cropMarker));
    assert(/Lote parcial/.test(await p.locator('#batchCount').textContent()));
    await p.setViewportSize({width:320,height:700});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
    await p.setViewportSize({width:390,height:844});
    await p.locator('#filaLimpar').click();await p.locator('#pdfPadrao').click();
    // Unicode long names: individual and ZIP preserve partial markers and original bodies.
    await p.locator('#pdfSemLimpeza').click();await p.locator('#pages').fill('');
    const longName='測'.repeat(80)+'a'.repeat(85)+'😀.pdf';
    await p.locator('#file').setInputFiles([
      {name:longName,mimeType:'application/pdf',buffer:cropPDF('twoPages')},
      {name:longName,mimeType:'application/pdf',buffer:cropPDF('twoPages')}
    ]);
    await p.locator('#btnConverter').click();await p.locator('#batch').waitFor({state:'visible'});
    const longBodies=await p.locator('#results pre').allTextContents();assert.equal(longBodies.length,2);
    assert(longBodies.every(t=>t===bothCrop));
    const dLong=p.waitForEvent('download');await p.locator('#results article').first().getByRole('button',{name:/Baixar/}).click();
    const singleLong=await dLong, nameLong=singleLong.suggestedFilename();
    assert.match(nameLong,/-parcial\.txt$/);assert(Buffer.byteLength(nameLong,'utf8')<=240);assert(!nameLong.includes('�'));
    assert.equal(fs.readFileSync(await singleLong.path(),'utf8'),bothCrop);
    const zipLong=await zipBytes('#btnZip');assert.equal(zipLong.length,3);
    assert.match(zipLong[1][0],/-parcial\.txt$/);assert.match(zipLong[2][0],/-parcial \(2\)\.txt$/);
    assert(zipLong.slice(1).every(e=>Buffer.byteLength(e[0],'utf8')<=240&&e[1]===bothCrop));
    await p.setViewportSize({width:320,height:700});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
    await p.setViewportSize({width:390,height:844});await p.locator('#filaLimpar').click();await p.locator('#pdfPadrao').click();
    // Form BBox: declared disjoint extent omits page; OCR not used to bypass.
    const {formBBoxPDF,marker:bboxFormMarker,visible:bboxFormVisible}=require('./form-bbox-fixture.cjs');
    await p.evaluate(()=>{window.formOcrCalls=[];const native=PDFText.openImages;PDFText.openImages=async function(...a){window.formOcrCalls.push('open');return native(...a);};window.restoreFormOcr=()=>PDFText.openImages=native;});
    await p.locator('#pdfSemLimpeza').click();await p.locator('#optOcr').check();await p.locator('#optOcrMisto').check();
    await p.locator('#file').setInputFiles({name:'form-fora.pdf',mimeType:'application/pdf',buffer:formBBoxPDF('hiddenImage')});
    await p.locator('#btnConverter').click();await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelector('#results pre'));
    const bboxFormOnly=await p.locator('#results pre').textContent();
    assert.match(bboxFormOnly,/extensão declarada de texto totalmente fora do BBox.*: 1/);
    assert(!bboxFormOnly.includes(bboxFormMarker));assert(!bboxFormOnly.includes(bboxFormVisible));
    assert.deepEqual(await p.evaluate(()=>window.formOcrCalls),[]);
    const bboxFormDl=p.waitForEvent('download');await p.locator('#results article').getByRole('button',{name:/Baixar/}).click();
    const bboxFormFile=await bboxFormDl;assert.equal(bboxFormFile.suggestedFilename(),'form-fora-parcial.txt');assert.equal(fs.readFileSync(await bboxFormFile.path(),'utf8'),bboxFormOnly);
    await p.evaluate(()=>window.restoreFormOcr());await p.locator('#optOcr').uncheck();await p.locator('#filaLimpar').click();
    await p.locator('#file').setInputFiles({name:'form-overhang.pdf',mimeType:'application/pdf',buffer:formBBoxPDF('base14Overhang')});
    await p.locator('#btnConverter').click();await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelector('#results pre'));
    const bboxOverhangBody=await p.locator('#results pre').textContent();assert(bboxOverhangBody.includes('-'));assert(!bboxOverhangBody.includes('Páginas omitidas por extensão'));
    await p.locator('#filaLimpar').click();
    // Tr7 clipping-only text: no native marker or OCR, Type3 confirmed and Tr3 preserved.
    const {clipTextPDF,marker:tr7Marker,visible:tr7Visible}=require('./clip-text-fixture.cjs');
    await p.evaluate(()=>{window.tr7OcrCalls=[];const native=PDFText.openImages;PDFText.openImages=async function(...a){window.tr7OcrCalls.push('open');const d=await native(...a),get=d.page;d.page=async function(n,...v){window.tr7OcrCalls.push(n);return get(n,...v);};return d;};window.restoreTr7Ocr=()=>PDFText.openImages=native;});
    await p.locator('#pdfSemLimpeza').click();await p.locator('#optOcr').check();await p.locator('#optOcrMisto').check();
    await p.locator('#file').setInputFiles({name:'tr7-oculto.pdf',mimeType:'application/pdf',buffer:clipTextPDF('hiddenImage')});
    await p.locator('#btnConverter').click();await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelector('#results pre'));
    const tr7Only=await p.locator('#results pre').textContent();
    assert.match(tr7Only,/Páginas omitidas por texto usado como recorte \(Tr 7\).*: 1/);
    assert(!tr7Only.includes(tr7Marker));assert(!tr7Only.includes(tr7Visible));
    assert.deepEqual(await p.evaluate(()=>window.tr7OcrCalls),[]);
    const tr7Dl=p.waitForEvent('download');await p.locator('#results article').getByRole('button',{name:/Baixar/}).click();
    const tr7File=await tr7Dl;assert.equal(tr7File.suggestedFilename(),'tr7-oculto-parcial.txt');assert.equal(fs.readFileSync(await tr7File.path(),'utf8'),tr7Only);
    await p.evaluate(()=>window.restoreTr7Ocr());await p.locator('#optOcr').uncheck();await p.locator('#filaLimpar').click();
    await p.locator('#file').setInputFiles({name:'tr7-dois.pdf',mimeType:'application/pdf',buffer:clipTextPDF('twoPages')});
    await p.locator('#btnConverter').click();await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelector('#results pre'));
    const tr7Both=await p.locator('#results pre').textContent();assert(tr7Both.includes(tr7Visible));assert(!tr7Both.includes(tr7Marker));
    await p.locator('#results .busca-resultado summary').click();
    const tr7Search=p.locator('#results').getByRole('searchbox',{name:'Palavra ou frase'});
    await tr7Search.fill(tr7Marker);await tr7Search.press('Enter');await p.waitForFunction(()=>document.querySelector('#results .busca-status').textContent.includes('Nenhuma ocorrência'));
    await p.locator('#pages').fill('2');await p.locator('#btnConverter').click();await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelector('#results pre'));
    const tr7Selected=await p.locator('#results pre').textContent();assert(tr7Selected.includes(tr7Visible));assert(!tr7Selected.includes(tr7Marker));assert(!/Páginas omitidas por texto usado como recorte/.test(tr7Selected));
    await p.locator('#pages').fill('');await p.locator('#filaLimpar').click();
    const tr7Modes=['hidden','paintAfter','type3','type3Code','unused','empty','type3Image'];
    await p.locator('#file').setInputFiles(tr7Modes.map(m=>({name:'tr7-'+m+'.pdf',mimeType:'application/pdf',buffer:clipTextPDF(m)})));
    await p.locator('#btnConverter').click();await p.locator('#batch').waitFor({state:'visible'});
    const tr7Bodies=await p.locator('#results pre').allTextContents();assert.equal(tr7Bodies.length,7);
    for(const i of [0,1,3])assert(/Páginas omitidas por texto usado como recorte/.test(tr7Bodies[i]));
    for(const i of [2,6])assert.equal(tr7Bodies[i],'A');
    for(const i of [4,5])assert.equal(tr7Bodies[i],tr7Visible);
    const tr7Zip=await zipBytes('#btnZip');assert.equal(tr7Zip.length,8);assert(!JSON.stringify(tr7Zip).includes(tr7Marker));
    assert(tr7Zip.some(e=>e[0]==='tr7-hidden-parcial.txt'));assert(tr7Zip.some(e=>e[0]==='tr7-type3.txt'&&e[1]==='A'));
    assert(/Lote parcial/.test(await p.locator('#batchCount').textContent()));
    await p.setViewportSize({width:320,height:700});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));await p.setViewportSize({width:390,height:844});
    await p.locator('#filaLimpar').click();await p.locator('#pdfPadrao').click();
    // Revisão atual somente; página anterior fictícia e raiz ambígua nunca saem.
    const {incremental,xrefStreamPDF,ambiguousPDF,current,old}=require('./xref-fixture.cjs');
    await p.locator('#file').setInputFiles([
      {name:'revisao.pdf',mimeType:'application/pdf',buffer:incremental()},
      {name:'xref-stream.pdf',mimeType:'application/pdf',buffer:xrefStreamPDF()},
      {name:'raiz-incerta.pdf',mimeType:'application/pdf',buffer:ambiguousPDF('fakeEOF')}
    ]);
    await p.locator('#btnConverter').click();await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelectorAll('#results pre').length===2);
    assert.equal(await p.locator('#results pre').count(),2);
    for(const value of await p.locator('#results pre').allTextContents()){assert.equal(value,current);assert(!value.includes(old));}
    assert.match(await p.locator('#results').textContent(),/Não foi possível confirmar o índice e o catálogo atuais/);
    const xrefZipDl=p.waitForEvent('download');await p.locator('#btnZip').click();
    const xrefZip=await xrefZipDl;assert.match(xrefZip.suggestedFilename(),/pdf-convertidos-parcial-/);
    const xrefEntries=await p.evaluate(async bytes=>{
      const u=new Uint8Array(bytes);return Promise.all(ReadZip.listar(u).map(async i=>({nome:i.nome,texto:new TextDecoder().decode(await ReadZip.extrair(u,i))})));
    },Array.from(fs.readFileSync(await xrefZip.path())));
    assert.equal(xrefEntries.length,3);
    assert(xrefEntries.filter(i=>i.nome!=='LEIA-ME-lote-parcial.txt').every(i=>i.texto===current&&!i.texto.includes(old)));
    await p.locator('#filaLimpar').click();await p.locator('#pdfPadrao').click();
    // P do Standard Handler: nem a imagem proibida chega ao caminho OCR.
    const permissionFixtures=require('./permissoes.json');
    const permFile=(key,name)=>({name,mimeType:'application/pdf',buffer:Buffer.from(permissionFixtures[key],'base64')});
    await p.evaluate(()=>{
      window.permissionOcrOpens=0;const original=PDFText.openImages;
      PDFText.openImages=async function(...a){window.permissionOcrOpens++;return original(...a);};
      window.restorePermissionOcr=()=>{PDFText.openImages=original;};
    });
    await p.locator('#optOcr').check();await p.locator('#optOcrMisto').check();
    await p.locator('#file').setInputFiles(permFile('imagem_proibida','imagem-sem-permissao.pdf'));
    await p.locator('#btnConverter').click();await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelector('#results').textContent.includes('não autoriza a extração geral'));
    assert.equal(await p.locator('#results pre').count(),0);assert(await p.locator('#batch').isHidden());
    assert.equal(await p.evaluate(()=>window.permissionOcrOpens),0);
    await p.locator('#filaLimpar').click();
    await p.locator('#file').setInputFiles([
      permFile('rc4_40_permitido','permitido-rc4.pdf'),permFile('aes128_permitido','permitido-aes.pdf'),
      permFile('acessibilidade_apenas','apenas-acessibilidade.pdf'),permFile('sem_p','permissao-incerta.pdf')
    ]);
    await p.locator('#btnConverter').click();await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelectorAll('#results pre').length===2);
    assert.equal(await p.locator('#results pre').count(),2);
    for(const v of await p.locator('#results pre').allTextContents())assert.match(v,/CONTEUDO FICTICIO DE TESTE/);
    assert.match(await p.locator('#results').textContent(),/não autoriza a extração geral/);
    assert.match(await p.locator('#results').textContent(),/Não foi possível confirmar as permissões de extração/);
    assert.equal(await p.evaluate(()=>window.permissionOcrOpens),2);
    const permZipDl=p.waitForEvent('download');await p.locator('#btnZip').click();
    const permZip=await permZipDl;assert.match(permZip.suggestedFilename(),/pdf-convertidos-parcial-/);
    const permEntries=await p.evaluate(async bytes=>{
      const u=new Uint8Array(bytes);return Promise.all(ReadZip.listar(u).map(async i=>({nome:i.nome,texto:new TextDecoder().decode(await ReadZip.extrair(u,i))})));
    },Array.from(fs.readFileSync(await permZip.path())));
    assert.equal(permEntries.length,3);
    assert(permEntries.filter(i=>i.nome!=='LEIA-ME-lote-parcial.txt').every(i=>i.nome.startsWith('permitido-')&&i.texto.includes('CONTEUDO FICTICIO DE TESTE')));
    await p.evaluate(()=>window.restorePermissionOcr());
    await p.locator('#filaLimpar').click();await p.locator('#pdfPadrao').click();
    // Cancel a large synthetic local PDF during its first slice; preserve the prior result,
    // do not call the parser on a truncated file, and retry the complete original bytes.
    const pad=Buffer.alloc(9*1024*1024,0x58);
    for(let i=0;i<pad.length;i+=4093)pad[i]=i%251;
    const textoLeitura='BT /F1 12 Tf 40 700 Td (LEITURA GRANDE FICTICIA) Tj ET';
    const objetosLeitura=['<< /Type /Catalog /Pages 2 0 R >>',
      '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
      '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 600 800] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>',
      '<< /Length '+textoLeitura.length+' >>\nstream\n'+textoLeitura+'\nendstream',
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
      '<< /Length '+pad.length+' >>\nstream\n'+pad.toString('latin1')+'\nendstream'];
    let fonteL='%PDF-1.4\n',offsL=[0];objetosLeitura.forEach((o,i)=>{offsL.push(fonteL.length);fonteL+=(i+1)+' 0 obj\n'+o+'\nendobj\n';});
    const xL=fonteL.length;fonteL+='xref\n0 '+offsL.length+'\n0000000000 65535 f \n'+offsL.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsL.length+' /Root 1 0 R >>\nstartxref\n'+xL+'\n%%EOF\n';
    const pdfL=Buffer.from(fonteL,'latin1'),hashL=require('node:crypto').createHash('sha256').update(pdfL).digest('hex');
    // Use a local test-only path for the >9 MiB fixture; large in-memory setInputFiles
    // otherwise needs base64 transport. The browser still reads a real local File.
    const caminhoL=path.join(require('node:os').tmpdir(),'pdf-ia-leitura-'+process.pid+'.pdf');
    fs.writeFileSync(caminhoL,pdfL);
    try{
      await p.locator('#file').setInputFiles({name:'antes-da-leitura.pdf',mimeType:'application/pdf',buffer:pdf});
      await p.locator('#file').setInputFiles(caminhoL);
      const nomeL=path.basename(caminhoL);
      await p.evaluate(nome=>{
        const fatia=File.prototype.slice,original=PDFText.extract;
        window.leituraTeste={fatias:[],parser:[],parar:true};
        File.prototype.slice=function(inicio,fim){
          if(this.name===nome)window.leituraTeste.fatias.push([inicio,fim]);
          return fatia.call(this,inicio,fim);
        };
        PDFText.extract=async function(bytes,...resto){
          const digest=await crypto.subtle.digest('SHA-256',bytes);
          window.leituraTeste.parser.push({tamanho:bytes.length,sha:Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('')});
          return original.call(this,bytes,...resto);
        };
        const el=document.querySelector('#progressText'),obs=new MutationObserver(()=>{
          if(window.leituraTeste.parar&&el.textContent.includes('Lendo arquivo (4.0 MB /')){
            window.leituraTeste.canceladoEm=el.textContent;document.querySelector('#btnCancel').click();
          }
        });obs.observe(el,{childList:true,characterData:true,subtree:true});
        window.restaurarLeitura=()=>{File.prototype.slice=fatia;PDFText.extract=original;obs.disconnect();};
      },nomeL);
      await p.locator('#btnConverter').click();
      await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelector('#results').textContent.includes('Conversão cancelada'));
      const leituraParcial=await p.evaluate(()=>window.leituraTeste);
      assert.match(leituraParcial.canceladoEm,/Lendo arquivo \(4.0 MB/);
      assert.deepEqual(leituraParcial.fatias,[[0,4*1024*1024]]);
      assert.equal(leituraParcial.parser.length,1);
      assert.equal(await p.locator('#results pre').count(),1);
      assert.match(await p.locator('#results pre').textContent(),/Documento de teste/);
      assert(!/Não foi possível ler/.test(await p.locator('#results').textContent()));
      assert.equal(await p.locator('#filaLista li').count(),2);
      assert(await p.locator('#batch').isVisible());assert.match(await p.locator('#batchCount').textContent(),/Lote parcial · 1 arquivo convertido/);
      const zipLWait=p.waitForEvent('download');await p.locator('#btnZip').click();const zipL=await zipLWait;
      assert.match(zipL.suggestedFilename(),/pdf-convertidos-parcial-/);
      const zipEntradasL=await p.evaluate(bytes=>ReadZip.listar(new Uint8Array(bytes)).map(x=>x.nome),Array.from(fs.readFileSync(await zipL.path())));
      assert.deepEqual(zipEntradasL,['LEIA-ME-lote-parcial.txt','antes-da-leitura.txt']);
      await p.evaluate(()=>{window.leituraTeste.parar=false;window.leituraTeste.fatias=[];window.leituraTeste.parser=[];});
      await p.locator('#btnConverter').click();
      await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelectorAll('#results pre').length===2);
      const leituraCompleta=await p.evaluate(()=>window.leituraTeste);
      assert.deepEqual(leituraCompleta.fatias,[[0,4*1024*1024],[4*1024*1024,8*1024*1024],[8*1024*1024,pdfL.length]]);
      assert.equal(leituraCompleta.parser.length,2);
      assert.deepEqual(leituraCompleta.parser[1],{tamanho:pdfL.length,sha:hashL});
      assert.match(await p.locator('#results pre').last().textContent(),/LEITURA GRANDE FICTICIA/);
      assert(!/Conversão cancelada/.test(await p.locator('#results').textContent()));
      console.log('LEITURA_COOPERATIVA',JSON.stringify({bytes:pdfL.length,fatiasCompleta:3,fatiasCancelada:1,hashPreservado:true,zipParcial:true}));
      await p.evaluate(()=>window.restaurarLeitura());
      // ZIP stored, containing the same complete PDF; prior and following
      // sources selected in one FileList. Never pass a partial ZIP to ReadZip.
      await p.locator('#filaLimpar').click();
      const membroZip=Buffer.from('dentro.zip.pdf'),crcL=require('node:zlib').crc32(pdfL);
      const localZ=Buffer.alloc(30);localZ.writeUInt32LE(0x04034b50);localZ.writeUInt16LE(20,4);localZ.writeUInt32LE(crcL,14);localZ.writeUInt32LE(pdfL.length,18);localZ.writeUInt32LE(pdfL.length,22);localZ.writeUInt16LE(membroZip.length,26);
      const centralZ=Buffer.alloc(46);centralZ.writeUInt32LE(0x02014b50);centralZ.writeUInt16LE(20,4);centralZ.writeUInt16LE(20,6);centralZ.writeUInt32LE(crcL,16);centralZ.writeUInt32LE(pdfL.length,20);centralZ.writeUInt32LE(pdfL.length,24);centralZ.writeUInt16LE(membroZip.length,28);
      const fimZ=Buffer.alloc(22);fimZ.writeUInt32LE(0x06054b50);fimZ.writeUInt16LE(1,8);fimZ.writeUInt16LE(1,10);fimZ.writeUInt32LE(centralZ.length+membroZip.length,12);fimZ.writeUInt32LE(localZ.length+membroZip.length+pdfL.length,16);
      const bytesZ=Buffer.concat([localZ,membroZip,pdfL,centralZ,membroZip,fimZ]),hashZ=require('node:crypto').createHash('sha256').update(bytesZ).digest('hex');
      const pastaZ=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'pdf-ia-zip-cooperativo-'));
      const caminhosZ=['antes-do-zip.pdf','grande.zip','depois-do-zip.pdf'].map(n=>path.join(pastaZ,n));
      fs.writeFileSync(caminhosZ[0],pdf);fs.writeFileSync(caminhosZ[1],bytesZ);fs.writeFileSync(caminhosZ[2],segundoPdf);
      try{
        await p.evaluate(()=>{
          const fatia=File.prototype.slice,original=ReadZip.pdfsDoZip;
          const hash=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
          window.zipLeitura={fatias:[],parser:[],membros:[],parar:true};
          File.prototype.slice=function(inicio,fim){if(this.name==='grande.zip')window.zipLeitura.fatias.push([inicio,fim]);return fatia.call(this,inicio,fim);};
          ReadZip.pdfsDoZip=async function(bytes,...resto){
            window.zipLeitura.parser.push(await hash(bytes));
            const r=await original.call(this,bytes,...resto);
            for(const f of r.arquivos)window.zipLeitura.membros.push(await hash(await f.arrayBuffer()));
            return r;
          };
          const el=document.querySelector('#progressText'),obs=new MutationObserver(()=>{
            if(window.zipLeitura.parar&&el.textContent.includes('Lendo ZIP (4.0 MB /')){
              window.zipLeitura.canceladoEm=el.textContent;document.querySelector('#btnCancel').click();
            }
          });obs.observe(el,{childList:true,characterData:true,subtree:true});
          window.restaurarZipLeitura=()=>{File.prototype.slice=fatia;ReadZip.pdfsDoZip=original;obs.disconnect();};
        });
        await p.locator('#file').setInputFiles(caminhosZ);
        await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelector('#results').textContent.includes('Importação interrompida'));
        const cancelZ=await p.evaluate(()=>window.zipLeitura);
        assert.match(cancelZ.canceladoEm,/Lendo ZIP \(4.0 MB/);
        assert.deepEqual(cancelZ.fatias,[[0,4*1024*1024]]);assert.deepEqual(cancelZ.parser,[]);assert.deepEqual(cancelZ.membros,[]);
        assert.deepEqual(await p.locator('#filaLista .fila-nome').allTextContents(),['antes-do-zip.pdf']);
        const avisoZ=await p.locator('#importacaoAviso').textContent();
        assert.match(avisoZ,/2 fonte\(s\) escolhida\(s\) não inspecionada\(s\) após interrupção/);
        assert(!/ZIP\(s\) sem catálogo|PDF\(s\) identificado\(s\) recusado|PDF\(s\) identificado\(s\) não processado/.test(avisoZ));
        await p.locator('#btnConverter').click();
        await p.waitForFunction(()=>document.querySelector('#progress').hidden&&!document.querySelector('#batch').hidden);
        const exportZ=await zipBytes('#btnZip');assert.deepEqual(exportZ.map(x=>x[0]),['LEIA-ME-importacao-incompleta.txt','antes-do-zip.txt']);
        assert.match(exportZ[0][1],/2 fonte\(s\) escolhida\(s\) não inspecionada/);
        assert.match(exportZ[0][1],/Não se conhece o total de PDFs/);
        // A new, explicit import with clean provenance; no automatic reimport.
        await p.locator('#filaLimpar').click();assert(await p.locator('#importacaoAviso').isHidden());
        await p.evaluate(()=>{window.zipLeitura.parar=false;window.zipLeitura.fatias=[];});
        await p.locator('#file').setInputFiles(caminhosZ);
        await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelectorAll('#filaLista li').length===3);
        assert.deepEqual(await p.locator('#filaLista .fila-nome').allTextContents(),['antes-do-zip.pdf','dentro.zip.pdf','depois-do-zip.pdf']);
        const completoZ=await p.evaluate(()=>window.zipLeitura);
        assert.deepEqual(completoZ.fatias,[[0,4*1024*1024],[4*1024*1024,8*1024*1024],[8*1024*1024,bytesZ.length]]);
        assert.deepEqual(completoZ.parser,[hashZ]);assert.deepEqual(completoZ.membros,[hashL]);
        assert(await p.locator('#importacaoAviso').isHidden());
        await p.locator('#btnConverter').click();
        await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelectorAll('#results pre').length===3);
        const completoExportZ=await zipBytes('#btnZip');
        assert.deepEqual(completoExportZ.map(x=>x[0]),['antes-do-zip.txt','dentro.zip.txt','depois-do-zip.txt']);
        assert.match(completoExportZ[1][1],/LEITURA GRANDE FICTICIA/);
        console.log('ZIP_LEITURA_COOPERATIVA',JSON.stringify({bytes:bytesZ.length,fatiasCancelada:1,parserCancelado:0,fontesPendentes:2,anterioresPreservadas:1,shaZip:true,shaPdf:true,exportados:3}));
      }finally{await p.evaluate(()=>window.restaurarZipLeitura());fs.rmSync(pastaZ,{force:true,recursive:true});}
    }finally{fs.rmSync(caminhoL,{force:true});}
    await p.locator('#filaLimpar').click();await p.locator('#pdfPadrao').click();
    // Cancelar durante xref, antes de qualquer página, e durante reindex OCR.
    const {manyObjectsPDF}=require('./xref-fixture.cjs');
    await p.setViewportSize({width:320,height:700});
    await p.locator('#file').setInputFiles({name:'preparo-moderado.pdf',mimeType:'application/pdf',buffer:manyObjectsPDF()});
    await p.evaluate(()=>{
      const el=document.querySelector('#progressText');
      window.preparoCanceladoEm='';
      const obs=new MutationObserver(()=>{
        if(el.textContent.includes('Indexando objetos atuais (512 /')){
          obs.disconnect();window.preparoCanceladoEm=el.textContent;document.querySelector('#btnCancel').click();
        }
      });obs.observe(el,{childList:true,characterData:true,subtree:true});
    });
    await p.locator('#btnConverter').click();
    await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelector('#results').textContent.includes('Conversão cancelada'));
    assert.match(await p.evaluate(()=>window.preparoCanceladoEm),/Indexando objetos atuais \(512/);
    assert.equal(await p.locator('#results pre').count(),0);assert(await p.locator('#batch').isHidden());
    assert.equal(await p.locator('#filaLista li').count(),1);
    assert(!/Não foi possível ler/.test(await p.locator('#results').textContent()));
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
    // Nova tentativa, mesma fila: conversão normal.
    await p.locator('#btnConverter').click();
    await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelector('#results pre'));
    assert.equal(await p.locator('#results pre').textContent(),current);
    await p.locator('#optOcr').check();await p.locator('#optOcrMisto').check();
    await p.evaluate(()=>{
      const el=document.querySelector('#progressText');
      window.preparoOcrCanceladoEm='';
      const obs=new MutationObserver(()=>{
        if(el.textContent.includes('OCR · Indexando objetos atuais (512 /')){
          obs.disconnect();window.preparoOcrCanceladoEm=el.textContent;document.querySelector('#btnCancel').click();
        }
      });obs.observe(el,{childList:true,characterData:true,subtree:true});
    });
    await p.locator('#btnConverter').click();
    await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelector('#results').textContent.includes('Conversão cancelada'));
    assert.match(await p.evaluate(()=>window.preparoOcrCanceladoEm),/OCR · Indexando objetos atuais \(512/);
    const prepOcr=await p.locator('#results pre').textContent();
    assert.match(prepOcr,new RegExp(current.replace('.','\\.')));assert.match(prepOcr,/Conversão interrompida durante OCR/);
    assert(!/O OCR falhou/.test(await p.locator('#results').textContent()));
    const prepOcrDl=p.waitForEvent('download');await p.locator('#results article').filter({has:p.locator('pre')}).getByRole('button',{name:/Baixar/}).click();
    const prepOcrOut=await prepOcrDl;assert.equal(prepOcrOut.suggestedFilename(),'preparo-moderado-parcial.txt');
    assert.equal(fs.readFileSync(await prepOcrOut.path(),'utf8'),prepOcr);
    await p.locator('#filaLimpar').click();await p.locator('#pdfPadrao').click();
    // Cancel during a long single-page operator stream, not only between pages.
    const {contentCancelPDF}=require('./content-cancel-fixture.cjs');
    await p.locator('#file').setInputFiles({name:'fluxo-longo.pdf',mimeType:'application/pdf',buffer:contentCancelPDF()});
    await p.evaluate(()=>{
      window.contentCancelTimer=false;window.contentCancelResult=null;
      const native=PDFText.extract;PDFText.extract=async function(...a){const r=await native(...a);window.contentCancelResult={cancelado:r.cancelado,paginas:r.pages.map(x=>x.n),interrompida:r.paginaInterrompida};return r;};
      window.restoreContentCancel=()=>PDFText.extract=native;
      const el=document.querySelector('#progressText'),obs=new MutationObserver(()=>{
        if(el.textContent.includes('página 1 (1/2)')){obs.disconnect();setTimeout(()=>{window.contentCancelTimer=true;document.querySelector('#btnCancel').click();},25);}
      });obs.observe(el,{childList:true,characterData:true,subtree:true});
    });
    await p.locator('#btnConverter').click();await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelector('#results').textContent.includes('Conversão cancelada'));
    assert(await p.evaluate(()=>window.contentCancelTimer));
    const ccResult=await p.evaluate(()=>window.contentCancelResult);assert(ccResult.cancelado);assert.deepEqual(ccResult.paginas,[1]);
    const ccText=await p.locator('#results pre').textContent();assert.match(ccText,/PRIMEIRA PAGINA COMPLETA/);
    assert(!/INICIO DA PAGINA INTERROMPIVEL|FINAL DA PAGINA INTERROMPIVEL/.test(ccText));
    assert.match(ccText,/Conversão interrompida antes de processar/);
    if(ccResult.interrompida)assert.match(ccText,/Página 2 interrompida durante a leitura: não exportada/);
    const ccDl=p.waitForEvent('download');await p.locator('#results article').filter({has:p.locator('pre')}).getByRole('button',{name:/Baixar/}).click();
    const ccOut=await ccDl;assert.equal(ccOut.suggestedFilename(),'fluxo-longo-parcial.txt');assert.equal(fs.readFileSync(await ccOut.path(),'utf8'),ccText);
    await p.evaluate(()=>window.restoreContentCancel());assert.equal(await p.locator('#filaLista li').count(),1);
    // Reprocessar funciona normalmente e não perde o arquivo original.
    await p.locator('#btnConverter').click();await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelector('#results pre'));
    assert.match(await p.locator('#results pre').textContent(),/INICIO DA PAGINA INTERROMPIVEL/);
    assert.match(await p.locator('#results pre').textContent(),/FINAL DA PAGINA INTERROMPIVEL/);
    await p.locator('#filaLimpar').click();
    // Busca em resultado inteiro sem expandir a prévia de 3000 caracteres.
    const {searchResultPDF}=require('./xref-fixture.cjs');
    const searchPdf=searchResultPDF();
    await p.locator('#optBordas').uncheck();
    await p.locator('#file').setInputFiles({name:'busca.pdf',mimeType:'application/pdf',buffer:searchPdf});
    await p.locator('#btnConverter').click();await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelector('#results pre'));
    const searchCard=p.locator('#results article').filter({has:p.locator('pre')});
    const curta=await searchCard.locator('pre').textContent();assert(curta.length<3100&&!curta.includes('Café exclusivo'));
    await searchCard.getByRole('button',{name:/Ver o texto inteiro/}).click();
    const searchBefore=await searchCard.locator('pre').textContent();assert.match(searchBefore,/Café exclusivo e CAFÉ exclusivo/);
    await searchCard.getByRole('button',{name:'Recolher texto'}).click();
    await searchCard.locator('.busca-resultado summary').click();
    const searchInput=searchCard.getByRole('searchbox',{name:'Palavra ou frase'});
    const searchStatus=searchCard.locator('.busca-status');
    await searchInput.fill('cafe exclusivo');await searchInput.press('Enter');
    await p.waitForFunction(()=>document.querySelector('#results .busca-status').textContent.includes('Ocorrência 1 de 2'));
    assert.equal(await searchCard.locator('.busca-trecho mark').textContent(),'Café exclusivo');
    assert.match(await searchStatus.textContent(),/Página de origem: 24/);
    const nextMatch=searchCard.getByRole('button',{name:'Próxima ocorrência'});
    assert((await nextMatch.boundingBox()).height>=44);
    await nextMatch.focus();await p.keyboard.press('Enter');
    assert.match(await searchStatus.textContent(),/Ocorrência 2 de 2/);
    assert.equal(await searchCard.locator('.busca-trecho mark').textContent(),'CAFÉ exclusivo');
    assert(await nextMatch.isDisabled());
    await searchCard.getByRole('button',{name:'Ocorrência anterior'}).click();
    assert.equal(await searchCard.locator('.busca-trecho mark').textContent(),'Café exclusivo');
    await searchCard.getByLabel('Ignorar acentos (latinos)').uncheck();
    await searchInput.press('Enter');await p.waitForFunction(()=>document.querySelector('#results .busca-status').textContent.includes('Nenhuma ocorrência'));
    await searchInput.fill('café exclusivo');await searchInput.press('Enter');
    await p.waitForFunction(()=>document.querySelector('#results .busca-status').textContent.includes('Ocorrência 1 de 2'));
    await searchInput.fill('<img>');await searchInput.press('Enter');
    await p.waitForFunction(()=>document.querySelector('#results .busca-status').textContent.includes('Ocorrência 1 de 1'));
    assert.equal(await searchCard.locator('.busca-trecho mark').textContent(),'<img>');
    assert.equal(await searchCard.locator('.busca-trecho img').count(),0);
    assert.match(await searchStatus.textContent(),/Página de origem: 24/);
    const expectedSnippet='Café exclusivo e CAFÉ exclusivo <img> fim.';
    assert(searchBefore.endsWith(expectedSnippet));
    await p.evaluate(()=>{
      window.mapClipDescriptor=Object.getOwnPropertyDescriptor(navigator,'clipboard');window.mapExecOriginal=document.execCommand;window.trechoCopiadoTeste='';
      Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async v=>{window.trechoCopiadoTeste=v;}}});
    });
    const copiarTrecho=searchCard.getByRole('button',{name:'Copiar trecho'});
    assert((await copiarTrecho.boundingBox()).height>=44);await copiarTrecho.click();
    await p.waitForFunction(()=>window.trechoCopiadoTeste.length>0);
    assert.equal(await p.evaluate(()=>window.trechoCopiadoTeste),expectedSnippet);
    await p.evaluate(()=>{
      Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:()=>Promise.reject(Error('bloqueada'))}});
      document.execCommand=()=>false;
    });
    await copiarTrecho.click();
    const manualTrecho=searchCard.getByLabel('Trecho original para copiar manualmente');
    await manualTrecho.waitFor({state:'visible'});
    assert.equal(await manualTrecho.inputValue(),expectedSnippet);
    assert.equal(await manualTrecho.evaluate(el=>el.selectionEnd-el.selectionStart),expectedSnippet.length);
    await p.evaluate(()=>{
      if(window.mapClipDescriptor)Object.defineProperty(navigator,'clipboard',window.mapClipDescriptor);else delete navigator.clipboard;
      document.execCommand=window.mapExecOriginal;delete window.trechoCopiadoTeste;
    });
    assert.equal(await searchCard.locator('pre').textContent(),curta);
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
    await p.setViewportSize({width:390,height:844});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
    assert(await p.evaluate(()=>!JSON.stringify(Object.entries(localStorage)).includes('cafe exclusivo')&&!JSON.stringify(Object.entries(sessionStorage)).includes('Café exclusivo')));
    const searchDl=p.waitForEvent('download');await searchCard.getByRole('button',{name:/Baixar/}).click();
    const searchOut=await searchDl;assert.equal(fs.readFileSync(await searchOut.path(),'utf8'),searchBefore);
    // Marcas ligadas não são confundidas com conteúdo de página.
    await p.locator('#optPages').check();await p.locator('#btnConverter').click();
    await p.waitForFunction(()=>document.querySelector('#progress').hidden&&document.querySelector('#results pre'));
    await searchCard.locator('.busca-resultado summary').click();
    await searchCard.getByRole('searchbox',{name:'Palavra ou frase'}).fill('[página 24]');
    await searchCard.getByRole('searchbox',{name:'Palavra ou frase'}).press('Enter');
    await p.waitForFunction(()=>document.querySelector('#results .busca-status').textContent.includes('Página de origem não atribuída'));
    await searchCard.getByRole('searchbox',{name:'Palavra ou frase'}).fill('cafe exclusivo');
    await searchCard.getByRole('searchbox',{name:'Palavra ou frase'}).press('Enter');
    await p.waitForFunction(()=>document.querySelector('#results .busca-status').textContent.includes('Página de origem: 24'));
    await p.locator('#filaLimpar').click();await p.locator('#pdfPadrao').click();
    await p.locator('#aba-yt').click();
    await p.locator('#ytBlocos').selectOption('32000');
    await p.locator('#ytCola').fill('Uma transcricao de teste criada somente para verificacao offline. Fiquem com Deus. O link na descrição é referência de estudo.');
    await p.locator('#ytUsarCola').click();
    await p.locator('#ytCola').fill('Uma segunda transcricao ficticia apenas para provar a exportacao.');
    await p.locator('#ytUsarCola').click();await p.locator('#ytConverter').click();
    await p.locator('#ytBatch').waitFor({state:'visible'});
    assert.match(await p.locator('#ytResults').textContent(),/transcricao de teste/);
    assert.match(await p.locator('#ytResults').textContent(),/Fiquem com Deus/);
    assert.match(await p.locator('#ytResults').textContent(),/referência de estudo/);
    assert(!/Dificuldade:|Nenhum termo de pesca/.test(await p.locator('#ytResults').textContent()));
    const individual=p.waitForEvent('download');
    await p.locator('#ytResults article').first().getByRole('button',{name:/Baixar/}).click();
    const file=await individual;assert.match(file.suggestedFilename(),/\.txt$/);
    assert.match(fs.readFileSync(await file.path(),'utf8'),/Fiquem com Deus/);
    await p.locator('input[name=ytFmt][value=md]').check();
    const dlYT=p.waitForEvent('download');await p.locator('#ytJoin').click();
    const ytJoined=await dlYT;assert.equal(ytJoined.suggestedFilename(),'playlist.txt');
    assert.match(fs.readFileSync(await ytJoined.path(),'utf8'),/segunda transcricao/);
    await p.locator('#ytLimparLote').click();
    await p.locator('#ytPerfil').selectOption('pesca');
    await p.locator('#ytCola').fill('Deixa o like e amarra o anzol para pescar tilápia com milho.');
    await p.locator('#ytUsarCola').click();await p.locator('#ytConverter').click();
    await p.locator('#ytResults article pre').waitFor();
    const pesca=await p.locator('#ytResults article pre').textContent();
    assert.match(pesca,/Tipo de Peixe/);assert.match(pesca,/Tilápia/);
    assert.match(await p.locator('#ytResults article .fname').textContent(),/\.md$/);
    await p.reload();assert.equal(await p.locator('#ytBlocos').inputValue(),'32000');assert.equal(await p.locator('#ytPerfil').inputValue(),'pesca');
    assert.equal(await p.locator('#ytResults article').count(),0);
    await p.locator('#ytPerfil').selectOption('geral');
    await p.locator('input[name=ytFmt][value=txt]').check();
    const lote=JSON.stringify({tipo:'lote',videos:[null,{legenda:12},{legenda:'Ensaio local com identificador inválido.',videoId:'../../invalido',titulo:'Um [título] <teste>'},{legenda:'Outra legenda de ensaio em texto.',videoId:'abcdefghijk',titulo:'Segunda'}]});
    await p.locator('#ytFile').setInputFiles([{name:'lote.lote.json',mimeType:'application/json',buffer:Buffer.from(lote)},{name:'vazio.txt',mimeType:'text/plain',buffer:Buffer.from('')}]);
    await p.waitForFunction(()=>document.querySelector('#ytResults').textContent.includes('Avisos ao importar legendas'));
    assert.equal(await p.locator('#ytLista .yt-item').count(),2);
    assert.match(await p.locator('#ytResults').textContent(),/identificador inválido/);
    assert.match(await p.locator('#ytResults').textContent(),/arquivo vazio/);
    await p.locator('#ytConverter').click();await p.locator('#ytBatch').waitFor({state:'visible'});
    const dlLote=p.waitForEvent('download');await p.locator('#ytZip').click();
    const loteDownload=await dlLote;const dadosZip=Array.from(fs.readFileSync(await loteDownload.path()));
    const zipInspecao=await p.evaluate(async bytes=>{
      const u=new Uint8Array(bytes),its=ReadZip.listar(u);
      return Promise.all(its.map(async i=>({nome:i.nome,texto:new TextDecoder().decode(await ReadZip.extrair(u,i))})));
    },dadosZip);
    assert.equal(zipInspecao.length,3);assert.equal(zipInspecao[0].nome,'LEIA-ME-importacao-incompleta.txt');
    assert.match(zipInspecao[0].texto,/1 fonte\(s\) local\(is\) recusada/);assert.match(zipInspecao[0].texto,/2 entrada\(s\) de lote identificado recusada/);
    assert(zipInspecao.every(i=>/\.txt$/.test(i.nome)&&!i.nome.includes('/')&&!i.nome.includes('..')));
    assert(zipInspecao.some(i=>i.texto.includes('identificador inválido')&&!i.texto.includes('youtube.com/watch?v=../../')));
    assert(zipInspecao.some(i=>i.nome.endsWith('-abcdefghijk.txt')));
    await p.locator('#ytLimparLote').click();
    // Intervalo da legenda confirmado mesmo sem imprimir marcas de tempo.
    await p.locator('#aba-pro').click();await p.locator('#proTempo').uncheck();await p.locator('#aba-yt').click();
    const timedText='1\n00:00:01,500 --> 00:00:03,250\nIntrodução fictícia.\n\n2\n00:00:08,500 --> 00:00:10,750\nReferência temporal exclusiva.\n';
    await p.locator('#ytFile').setInputFiles({name:'tempos.srt',mimeType:'text/plain',buffer:Buffer.from(timedText,'utf8')});
    await p.waitForFunction(()=>document.querySelectorAll('#ytLista .yt-item').length===1);
    await p.locator('#ytCola').fill('Texto avulso sem cronologia confirmada. Outra referência.');
    await p.locator('#ytUsarCola').click();await p.locator('#ytConverter').click();await p.locator('#ytBatch').waitFor({state:'visible'});
    const timedCard=p.locator('#ytResults article').filter({hasText:'Referência temporal exclusiva'});
    const untimedCard=p.locator('#ytResults article').filter({hasText:'Texto avulso sem cronologia confirmada'});
    const timedBefore=await timedCard.locator('pre').textContent();
    assert(!timedBefore.includes('[0:08]'));
    await timedCard.locator('.busca-resultado summary').click();
    const timedInput=timedCard.getByRole('searchbox',{name:'Palavra ou frase'});
    await timedInput.fill('referencia temporal exclusiva');await timedInput.press('Enter');
    await p.waitForFunction(()=>Array.from(document.querySelectorAll('#ytResults .busca-status')).some(e=>e.textContent.includes('0:08,500–0:10,750')));
    assert.match(await timedCard.locator('.busca-status').textContent(),/não é o tempo exato da ocorrência/);
    assert.equal(await timedCard.locator('.busca-trecho mark').textContent(),'Referência temporal exclusiva');
    await untimedCard.locator('.busca-resultado summary').click();
    const untimedInput=untimedCard.getByRole('searchbox',{name:'Palavra ou frase'});
    await untimedInput.fill('cronologia confirmada');await untimedInput.press('Enter');
    await p.waitForFunction(()=>Array.from(document.querySelectorAll('#ytResults .busca-status')).some(e=>e.textContent.includes('Tempo de origem não atribuído')));
    assert.match(await untimedCard.locator('.busca-status').textContent(),/Tempo de origem não atribuído/);
    const globalYt=p.locator('#buscaLoteYT'),yStatus=globalYt.locator('.busca-status');
    const yBefore=await zipBytes('#ytZip');
    await globalYt.locator('summary').click();
    await globalYt.getByRole('searchbox',{name:'Palavra ou frase'}).fill('referência');
    await globalYt.getByRole('searchbox',{name:'Palavra ou frase'}).press('Enter');
    await p.waitForFunction(()=>document.querySelector('#buscaLoteYT .busca-status').textContent.includes('Ocorrência 1 de 2'));
    assert.match(await yStatus.textContent(),/Arquivo 1 de 2: tempos/);
    assert.match(await yStatus.textContent(),/0:08,500–0:10,750/);
    await globalYt.getByRole('button',{name:'Próxima ocorrência'}).click();
    assert.match(await yStatus.textContent(),/Arquivo 2 de 2:/);
    assert.match(await yStatus.textContent(),/Tempo de origem não atribuído/);
    assert.match(await globalYt.locator('.busca-trecho').textContent(),/Outra referência/);
    assert.deepEqual(await zipBytes('#ytZip'),yBefore);
    const selYt=p.locator('#selecaoYT'),ytBoxes=selYt.getByRole('checkbox');
    await selYt.locator('summary').click();assert.equal(await ytBoxes.count(),2);
    await selYt.getByRole('button',{name:'Desmarcar todos',exact:true}).click();
    assert(await p.locator('#ytZip').isDisabled());assert(await p.locator('#ytJoin').isDisabled());
    await ytBoxes.last().check();
    const yFiltered=await zipBytes('#ytZip');
    assert.equal(yFiltered.length,2);assert.match(yFiltered[0][1],/1 de 2 resultados convertidos/);
    assert.equal(yFiltered[1][1],await untimedCard.locator('pre').textContent());
    assert(!JSON.stringify(yFiltered).includes('Referência temporal exclusiva'));
    const yJoinWait=p.waitForEvent('download');await p.locator('#ytJoin').click();
    const yJoined=await yJoinWait;assert.equal(yJoined.suggestedFilename(),'playlist-selecao.txt');
    const yJoinText=fs.readFileSync(await yJoined.path(),'utf8');
    assert.match(yJoinText,/Playlist — seleção de resultados/);
    assert.match(yJoinText,/Texto avulso sem cronologia confirmada/);
    assert(!yJoinText.includes('Referência temporal exclusiva'));
    await selYt.getByRole('button',{name:'Marcar todos',exact:true}).click();
    assert.deepEqual(await zipBytes('#ytZip'),yBefore);

    assert(await p.evaluate(()=>!JSON.stringify(Object.entries(localStorage)).includes('referência')&&!JSON.stringify(Object.entries(sessionStorage)).includes('referência')));

    await p.setViewportSize({width:320,height:700});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
    await p.setViewportSize({width:390,height:844});
    const timedDl=p.waitForEvent('download');await timedCard.getByRole('button',{name:/Baixar/}).click();
    const timedOut=await timedDl;assert.equal(fs.readFileSync(await timedOut.path(),'utf8'),timedBefore);
    // Marcas geradas no Markdown não recebem atribuição temporal própria.
    await p.locator('#aba-pro').click();await p.locator('#proTempo').check();await p.locator('#aba-yt').click();
    await p.locator('input[name=ytFmt][value=md]').check();await p.locator('#ytConverter').click();await p.locator('#ytBatch').waitFor({state:'visible'});
    const timedMarkdown=await timedCard.locator('pre').textContent();
    assert.match(timedMarkdown,/\[0:08\]/);
    await timedCard.locator('.busca-resultado summary').click();
    await timedCard.getByRole('searchbox',{name:'Palavra ou frase'}).fill('[0:08]');await timedCard.getByRole('searchbox',{name:'Palavra ou frase'}).press('Enter');
    await p.waitForFunction(()=>Array.from(document.querySelectorAll('#ytResults .busca-status')).some(e=>e.textContent.includes('Tempo de origem não atribuído')));
    assert.match(await timedCard.locator('.busca-status').textContent(),/Tempo de origem não atribuído/);
    await timedCard.getByRole('searchbox',{name:'Palavra ou frase'}).fill('referencia temporal exclusiva');await timedCard.getByRole('searchbox',{name:'Palavra ou frase'}).press('Enter');
    await p.waitForFunction(()=>Array.from(document.querySelectorAll('#ytResults .busca-status')).some(e=>e.textContent.includes('0:08,500–0:10,750')));
    const timedMdDl=p.waitForEvent('download');await timedCard.getByRole('button',{name:/Baixar/}).click();
    const timedMdOut=await timedMdDl;assert.equal(fs.readFileSync(await timedMdOut.path(),'utf8'),timedMarkdown);
    await p.locator('#ytLimparLote').click();await p.locator('input[name=ytFmt][value=txt]').check();
    await p.locator('#ytBlocos').selectOption('8000');
    await p.evaluate(()=>{Object.defineProperty(navigator,'share',{configurable:true,value:async()=>{throw Error('não deve compartilhar blocos')}});Object.defineProperty(navigator,'canShare',{configurable:true,value:()=>true});});
    await p.locator('#ytCola').fill(('Ação sintética com café e emoji 😀 para exportar. ').repeat(1000)+' MARCADOR FINAL ÚNICO 😀.');
    await p.locator('#ytUsarCola').click();
    await p.locator('#ytCola').fill('Segunda transcrição não selecionada, não deve sair no ZIP.');
    await p.locator('#ytUsarCola').click();
    const checks=p.locator('#ytLista input[type=checkbox]');
    assert.equal(await checks.count(),2);
    await checks.nth(1).uncheck();
    assert.equal(await p.locator('#ytLista .yt-item').count(),2);
    await checks.nth(0).uncheck();assert(await p.locator('#ytConverter').isDisabled());
    await checks.nth(0).check();
    await p.locator('#ytConverter').click();
    const long=p.locator('#ytResults article');
    await long.first().locator('pre').waitFor();
    assert.equal(await long.getByRole('button',{name:'Compartilhar arquivo'}).count(),0);
    assert.equal(await long.count(),1);
    const curtaYt=await long.locator('pre').textContent();
    assert(curtaYt.length<3100&&!curtaYt.includes('MARCADOR FINAL'));
    await long.locator('.busca-resultado summary').click();
    const searchYt=long.getByRole('searchbox',{name:'Palavra ou frase'});
    await searchYt.fill('marcador final unico');await searchYt.press('Enter');
    await p.waitForFunction(()=>document.querySelector('#ytResults .busca-status').textContent.includes('Ocorrência 1 de 1'));
    assert.match(await long.locator('.busca-trecho mark').textContent(),/MARCADOR FINAL ÚNICO/i);
    await searchYt.fill('😀');await searchYt.press('Enter');
    await p.waitForFunction(()=>document.querySelector('#ytResults .busca-trecho mark')?.textContent==='😀');
    assert.equal(await long.locator('.busca-trecho mark').textContent(),'😀');
    assert.equal(await long.locator('pre').textContent(),curtaYt);
    assert(await p.evaluate(()=>!JSON.stringify(Object.entries(localStorage)).includes('marcador final unico')));
    await p.evaluate(()=>{
      Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:()=>Promise.reject(Error('bloqueada'))}});
      document.execCommand=()=>false;
    });
    await long.getByRole('button',{name:'Copiar texto'}).click();
    await p.waitForFunction(()=>window.getSelection().toString().length>3003);
    const preview=await long.locator('pre').textContent();
    assert.equal(await p.evaluate(()=>window.getSelection().getRangeAt(0).cloneContents().textContent),preview);
    assert.equal((await p.evaluate(()=>window.getSelection().toString())).trimEnd(),preview.trimEnd());
    const blockWait=p.waitForEvent('download');
    await long.getByRole('button',{name:/Baixar .*blocos/}).click();
    const blockDownload=await blockWait;
    const unpacked=await p.evaluate(async bytes=>{
      const u=new Uint8Array(bytes),its=ReadZip.listar(u);
      return Promise.all(its.map(async i=>new TextDecoder('utf-8',{fatal:true}).decode(await ReadZip.extrair(u,i))));
    },Array.from(fs.readFileSync(await blockDownload.path())));
    assert(unpacked.length>1);
    assert.equal(unpacked.map(t=>t.slice(t.indexOf('\n\n')+2)).join(''),preview);
    assert(!unpacked.join('').includes('Segunda transcrição não selecionada'));
    await p.reload();assert.equal(await p.locator('#ytLista .yt-item').count(),0);
    // Long preview is bounded, but complete search/download remain original.
    await p.locator('#aba-yt').click();if(!(await p.locator('#ytCola').isVisible()))await p.locator('.yt-outras>summary').click();
    await p.locator('input[name=ytFmt][value=txt]').check();
    await p.locator('#ytBlocos').selectOption('0');
    const gigante=('FRASE FICTÍCIA PARA TESTE 😀. ').repeat(8000)+' MARCADOR PAGINA FINAL ÚNICO.';
    await p.locator('#ytCola').fill(gigante);await p.locator('#ytUsarCola').click();await p.locator('#ytConverter').click();
    const grande=p.locator('#ytResults article').filter({has:p.locator('pre')});await grande.locator('pre').waitFor();
    assert((await grande.locator('pre').textContent()).length<3100);
    await grande.getByRole('button',{name:/Ver texto em partes/}).click();
    await p.waitForFunction(()=>document.querySelector('#ytResults .previa-paginada:not([hidden]) [role=status]')?.textContent.startsWith('Parte 1 de '));
    const partes=[];
    for(let i=0;i<1000;i++){
      const t=await grande.locator('pre').textContent();assert(t.length<=12000);assert(!/[\uD800-\uDBFF]$/.test(t)&&! /^[\uDC00-\uDFFF]/.test(t));partes.push(t);
      if(await grande.getByRole('button',{name:'Próxima parte'}).isDisabled())break;
      await grande.getByRole('button',{name:'Próxima parte'}).click();
      await p.waitForFunction(n=>document.querySelector('#ytResults .previa-paginada [role=status]')?.textContent.startsWith('Parte '+n+' de '),i+2);
    }
    const completo=partes.join('');assert(completo.length>200000);assert.match(completo,/MARCADOR PAGINA FINAL ÚNICO/i);
    await grande.getByRole('button',{name:'Parte anterior'}).click();await p.waitForFunction(n=>document.querySelector('#ytResults .previa-paginada [role=status]')?.textContent.startsWith('Parte '+n+' de '),partes.length-1);assert.equal(await grande.locator('pre').textContent(),partes.at(-2));
    await grande.getByRole('button',{name:'Última parte'}).click();await p.waitForFunction(n=>document.querySelector('#ytResults .previa-paginada [role=status]')?.textContent.startsWith('Parte '+n+' de '),partes.length);assert.equal(await grande.locator('pre').textContent(),partes.at(-1));
    await grande.locator('.busca-resultado summary').click();
    await grande.getByRole('searchbox',{name:'Palavra ou frase'}).fill('MARCADOR PAGINA FINAL ÚNICO');
    await grande.getByRole('searchbox',{name:'Palavra ou frase'}).press('Enter');
    await p.waitForFunction(()=>document.querySelector('#ytResults .busca-resultado .busca-status')?.textContent.includes('Ocorrência 1 de 1'));
    assert.match(await grande.locator('.busca-trecho mark').textContent(),/MARCADOR PAGINA FINAL ÚNICO/i);
    await p.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{window.__copiadoGrande=text}}}));
    await grande.getByRole('button',{name:'Copiar texto'}).click();await p.waitForFunction(()=>window.__copiadoGrande);
    const copiadoGrande=await p.evaluate(()=>window.__copiadoGrande);
    let dif=0;while(dif<Math.min(copiadoGrande.length,completo.length)&&copiadoGrande.charCodeAt(dif)===completo.charCodeAt(dif))dif++;
    assert(copiadoGrande===completo,JSON.stringify({copiado:copiadoGrande.length,previa:completo.length,partes:partes.map(t=>t.length),dif,actual:copiadoGrande.slice(dif-25,dif+25),expected:completo.slice(dif-25,dif+25)}));
    await grande.getByRole('button',{name:'Copiar texto'}).waitFor();
    const grandeWait=p.waitForEvent('download');await grande.getByRole('button',{name:/Baixar/}).click();const grandeDl=await grandeWait;
    assert.equal(fs.readFileSync(await grandeDl.path(),'utf8'),completo);
    await p.evaluate(()=>{Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:()=>Promise.reject(Error('bloqueada'))}});document.execCommand=()=>false;window.getSelection().removeAllRanges();});
    await grande.getByRole('button',{name:'Copiar texto'}).click();
    await grande.getByRole('button',{name:'Baixe o arquivo completo'}).waitFor();assert.equal(await p.evaluate(()=>window.getSelection().toString()),'');
    await p.setViewportSize({width:320,height:720});
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
    await p.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
    const prevAxe=await p.evaluate(async()=>{const a=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}});return a.violations.map(v=>v.id);});assert.deepEqual(prevAxe,[]);
    await p.setViewportSize({width:390,height:844});
    console.log('PREVIA_GRANDE',JSON.stringify({unidades:completo.length,partes:partes.length,maior:Math.max(...partes.map(t=>t.length)),busca:true,copiaIntegral:true,downloadIgual:true,bloqueioSeguro:true,reflow320:true,axe:true}));
    await grande.getByRole('button',{name:'Recolher texto'}).click();await grande.locator('.previa-paginada').waitFor({state:'hidden'});assert((await grande.locator('pre').textContent()).length<3100);
    await p.locator('#ytLimparLote').click();
    await p.evaluate(()=>{delete navigator.clipboard;});
    // UTF-16 com BOM, UTF-8 BOM e arquivos inválidos coexistem sem apagar os bons.
    const phrase='Ação de ensaio: café e emoji 😀.';
    const raw=Buffer.from('1\r\n00:00:01,500 --> 00:00:03,250\r\n'+phrase+'\r\n','utf16le');
    const arquivo=(name,buffer)=>({name,mimeType:'text/plain',buffer});
    await p.locator('#ytFile').setInputFiles([
      arquivo('01-le.srt',Buffer.concat([Buffer.from([0xff,0xfe]),raw])),
      arquivo('02-be.srt',Buffer.concat([Buffer.from([0xfe,0xff]),Buffer.from(raw).swap16()])),
      arquivo('03-utf8.txt',Buffer.concat([Buffer.from([0xef,0xbb,0xbf]),Buffer.from(phrase)])),
      arquivo('04-codificacao.txt',Buffer.from([0xe7,0xe3,0x6f])),
      arquivo('05-sem-bom.srt',raw),
      arquivo('05-ascii-sem-bom.txt',Buffer.from('Texto com NUL','utf16le')),
      arquivo('06.lote.json',Buffer.from('{"tipo":"lote",')),
      arquivo('07.lote.json',Buffer.from('{"tipo":"lote","videos":[]}')),
      arquivo('08.json',Buffer.from('{"qualquer":1}')),
      arquivo('09.lote.json',Buffer.from(JSON.stringify({tipo:'lote',videos:[{legenda:'a\uD800'}, {legenda:phrase,titulo:'Válida',videoId:'ID-INVALIDO-EXTRA'}]}))),
      arquivo('10.json3',Buffer.from(JSON.stringify({events:[{segs:[{utf8:'a\uD800'}]}]}))),
      arquivo('11-extensao-invalida.bin',Buffer.from('Fonte fictícia não inspecionada.'))
    ]);
    await p.waitForFunction(()=>document.querySelector('#ytResults').textContent.includes('JSON inválido'));
    const avisos=await p.locator('#ytResults').textContent();
    assert.match(avisos,/codificação inválida ou incerta/);assert.match(avisos,/NUL/);
    assert.match(avisos,/lote vazio/);assert.match(avisos,/JSON sem lista/);assert.match(avisos,/Unicode inválido/);
    assert.equal(await p.locator('#ytLista .yt-item').count(),4);
    assert.match(avisos,/identificador inválido; legenda mantida sem link/);
    const avisoOrigemYT=await p.locator('#ytImportacaoAviso').textContent();
    assert.match(avisoOrigemYT,/1 fonte\(s\) de extensão não admitida/);
    assert.match(avisoOrigemYT,/7 fonte\(s\) local\(is\) recusada\(s\)/);
    assert.match(avisoOrigemYT,/1 entrada\(s\) de lote identificado recusada\(s\)/);
    assert(!/não processada|após interrupção ou limite/.test(avisoOrigemYT));
    await p.locator('#ytConverter').click();
    await p.locator('#ytBatch').waitFor({state:'visible'});
    assert.equal(await p.locator('#ytResults article pre').count(),4);
    const origemTxt=await p.locator('#ytResults article pre').allTextContents();
    for(const txt of origemTxt)assert(txt.includes(phrase)&&!txt.includes('�'));
    assert.match(await p.locator('#ytBatchCount').textContent(),/Importação local incompleta/);
    assert(!/Lote parcial/.test(await p.locator('#ytBatchCount').textContent()));
    const origemZip=await zipBytes('#ytZip');assert.equal(origemZip.length,5);assert.equal(origemZip[0][0],'LEIA-ME-importacao-incompleta.txt');
    assert.match(origemZip[0][1],/7 fonte\(s\) local\(is\) recusada/);assert.match(origemZip[0][1],/1 entrada\(s\) de lote identificado recusada/);
    assert(!/04-codificacao|11-extensao|ID-INVALIDO|Válida|Ação de ensaio/.test(origemZip[0][1]));
    assert.deepEqual(origemZip.slice(1).map(x=>x[1]),origemTxt);
    await p.locator('#selecaoYT summary').click();await p.locator('#selecaoYT input').first().uncheck();
    const origemSel=await zipBytes('#ytZip');assert.deepEqual(origemSel.map(x=>x[0]),['LEIA-ME-selecao.txt','LEIA-ME-importacao-incompleta.txt',...origemZip.slice(2).map(x=>x[0])]);
    assert.match(origemSel[0][1],/3 de 4 resultados/);assert.match(origemSel[0][1],/a importação teve pendências/);
    assert.equal(origemSel[1][1],origemZip[0][1]);assert.deepEqual(origemSel.slice(2).map(x=>x[1]),origemTxt.slice(1));
    // Independent conversion partiality and local import provenance coexist.
    await p.evaluate(()=>{
      const caixa=document.querySelector('#ytResults'),o=new MutationObserver(()=>{
        if(caixa.querySelectorAll('article pre').length>=2){o.disconnect();document.querySelector('#ytCancelar').click();}
      });o.observe(caixa,{childList:true});
    });
    await p.locator('#ytConverter').click();await p.waitForFunction(()=>document.querySelector('#ytProgress').hidden&&document.querySelector('#ytResults').textContent.includes('Conversão interrompida'));
    const ambosZip=await zipBytes('#ytZip');assert.equal(ambosZip.length,4);
    assert.deepEqual(ambosZip.slice(0,2).map(x=>x[0]),['LEIA-ME-importacao-incompleta.txt','LEIA-ME-lote-parcial.txt']);
    assert.equal(ambosZip[0][1],origemZip[0][1]);assert.match(ambosZip[1][1],/2 transcrições com resultado de 4/);
    await p.locator('#selecaoYT summary').click();await p.locator('#selecaoYT input').first().uncheck();
    const tresNotas=await zipBytes('#ytZip');
    assert.deepEqual(tresNotas.slice(0,3).map(x=>x[0]),['LEIA-ME-selecao.txt','LEIA-ME-importacao-incompleta.txt','LEIA-ME-lote-parcial.txt']);
    assert.equal(tresNotas.length,4);assert.equal(tresNotas[1][1],origemZip[0][1]);
    await p.locator('#ytConverter').click();await p.waitForFunction(()=>document.querySelector('#ytProgress').hidden&&document.querySelectorAll('#ytResults pre').length===4);
    assert.deepEqual(await zipBytes('#ytZip'),origemZip);
    // A subsequent rejected source updates only queue provenance; previous
    // results and their export note retain the snapshot until reconversion.
    await p.locator('#ytFile').setInputFiles(arquivo('novo-invalido.json',Buffer.from('{')));
    await p.waitForFunction(()=>document.querySelector('#ytImportacaoAviso').textContent.includes('8 fonte(s) local(is) recusada(s)'));
    assert.match(await p.locator('#ytImportacaoResultado').textContent(),/7 fonte\(s\) local\(is\) recusada/);
    assert.deepEqual(await zipBytes('#ytZip'),origemZip);
    await p.locator('#ytConverter').click();await p.waitForFunction(()=>document.querySelector('#ytProgress').hidden&&document.querySelectorAll('#ytResults pre').length===4);
    const origemNovo=await zipBytes('#ytZip');assert.match(origemNovo[0][1],/8 fonte\(s\) local\(is\) recusada/);assert.deepEqual(origemNovo.slice(1),origemZip.slice(1));
    assert(!JSON.stringify(await p.evaluate(()=>Object.entries(localStorage))).includes('importacao-incompleta'));
    await p.locator('#ytLimparLote').click();assert(await p.locator('#ytImportacaoAviso').isHidden());assert(await p.locator('#ytImportacaoResultado').isHidden());
    await p.locator('#ytFile').setInputFiles(arquivo('isolado.bin',Buffer.from('Extensão fictícia.')));
    assert(await p.locator('#ytLimparOrigemVazia').isVisible());assert(await p.locator('#ytLote').isHidden());
    await p.locator('#ytLimparOrigemVazia').click();assert(await p.locator('#ytImportacaoAviso').isHidden());assert(await p.locator('#ytLimparOrigemVazia').isHidden());
    const cap=JSON.stringify({tipo:'lote',videos:Array.from({length:501},(_,i)=>({legenda:'Frase fictícia '+i,titulo:'Teste '+i}))});
    await p.locator('#ytFile').setInputFiles([arquivo('limite.lote.json',Buffer.from(cap)),arquivo('zz-pendente.txt',Buffer.from('Fonte posterior fictícia.'))]);
    await p.waitForFunction(()=>document.querySelector('#ytResults').textContent.includes('limite de 500 itens'));
    const limiteOrigem=await p.locator('#ytImportacaoAviso').textContent();
    assert.match(limiteOrigem,/1 fonte\(s\) escolhida\(s\) não inspecionada/);
    assert.match(limiteOrigem,/1 entrada\(s\) de lote identificado não processada/);
    assert(!/recusada/.test(limiteOrigem));
    assert.equal(await p.locator('#ytLista .yt-item').count(),40);assert.match(await p.locator('#ytResumo').textContent(),/500 vídeo\(s\).*500 com transcrição.*500 selecionada/);
    await p.locator('#ytUltima').click();await p.waitForFunction(()=>document.querySelector('#ytPaginaInfo').textContent.includes('481–500 de 500'));
    assert.equal(await p.locator('#ytLista .yt-item').count(),20);assert.equal(await p.locator('#ytLista .yt-item-num').first().textContent(),'481');
    await p.locator('#ytLista input[type=checkbox]').last().uncheck();assert.match(await p.locator('#ytResumo').textContent(),/499 selecionada/);
    await p.locator('#ytPrimeira').click();await p.waitForFunction(()=>document.querySelector('#ytPaginaInfo').textContent.includes('1–40 de 500'));
    assert(await p.locator('#ytLista input[type=checkbox]').first().isChecked());
    await p.locator('#ytUltima').click();await p.waitForFunction(()=>document.querySelector('#ytPaginaInfo').textContent.includes('481–500 de 500'));
    assert(!await p.locator('#ytLista input[type=checkbox]').last().isChecked());
    await p.locator('#ytLimparLote').click();assert.equal(await p.locator('#ytLista .yt-item').count(),0);
    // Ready and pending entries across pages: retain checkbox state and even invalid drafts.
    const multi=JSON.stringify({tipo:'lote',videos:Array.from({length:42},(_,i)=>({legenda:'Frase sintética da transcrição '+(i+1)+' para exportação.',titulo:'Paginação '+String(i+1).padStart(2,'0')}))});
    await p.locator('#ytFile').setInputFiles(arquivo('paginado.lote.json',Buffer.from(multi)));
    await p.waitForFunction(()=>document.querySelector('#ytResumo').textContent.includes('42 com transcrição'));
    assert.equal(await p.locator('#ytLista .yt-item').count(),40);
    await p.locator('#ytLista input[type=checkbox]').first().uncheck();
    if(!(await p.locator('#ytUrl2').isVisible()))await p.locator('.yt-outras>summary').click();
    await p.locator('#ytUrl2').fill('https://youtu.be/AAAAAAAAA01');await p.locator('#ytAdd').click();
    await p.waitForFunction(()=>document.querySelector('#ytResumo').textContent.includes('43 vídeo'));
    await p.locator('#ytUltima').click();await p.waitForFunction(()=>document.querySelector('#ytPaginaInfo').textContent.includes('41–43 de 43'));
    const draftPaginado='RASCUNHO FICTÍCIO'+String.fromCharCode(0);
    await p.locator('#ytLista textarea').fill(draftPaginado);await p.locator('#ytPrimeira').click();
    await p.waitForFunction(()=>document.querySelector('#ytPaginaInfo').textContent.includes('1–40 de 43'));
    assert(!await p.locator('#ytLista input[type=checkbox]').first().isChecked());
    await p.locator('#ytUltima').click();await p.waitForFunction(()=>document.querySelector('#ytPaginaInfo').textContent.includes('41–43 de 43'));
    assert.equal(await p.locator('#ytLista textarea').inputValue(),draftPaginado);assert.equal(await p.locator('#ytLista textarea').getAttribute('aria-invalid'),'true');
    await p.locator('#ytLista input[type=checkbox]').last().uncheck();
    await p.locator('#ytLista .yt-item-x').last().click();await p.waitForFunction(()=>document.querySelector('#ytResumo').textContent.includes('42 vídeo'));
    assert(await p.locator('#ytLista .yt-item-x').last().evaluate(e=>document.activeElement===e));
    assert.match(await p.locator('#ytResumo').textContent(),/42 com transcrição.*40 selecionada/);
    await p.setViewportSize({width:320,height:720});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
    await p.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
    const ytPagAxe=await p.evaluate(async()=>{const a=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}});return a.violations.map(v=>v.id);});assert.deepEqual(ytPagAxe,[]);
    await p.setViewportSize({width:390,height:844});
    await p.locator('#ytConverter').click();await p.waitForFunction(()=>document.querySelector('#ytProgress').hidden&&document.querySelectorAll('#ytResults pre').length===40);
    const bytesYT=(await p.locator('#ytResults pre').allTextContents()).reduce((n,t)=>n+Buffer.byteLength(t,'utf8'),0);
    assert.match(await p.locator('#ytBatchCount').getAttribute('title'),new RegExp('^'+bytesYT+' bytes UTF-8'));
    assert.match(await p.locator('#ytResults article .stat.savings em').first().textContent(),/palavras/);
    const ytPagZipWait=p.waitForEvent('download');await p.locator('#ytZip').click();const ytPagZip=await ytPagZipWait;
    const ytPagNomes=await p.evaluate(bytes=>ReadZip.listar(new Uint8Array(bytes)).map(x=>x.nome),Array.from(fs.readFileSync(await ytPagZip.path())));
    assert.equal(ytPagNomes.length,40);assert(ytPagNomes.some(n=>n.includes('02'))&&ytPagNomes.some(n=>n.includes('41')));assert(!ytPagNomes.some(n=>n.includes('01')||n.includes('42')));
    console.log('YT_PAGINADA',JSON.stringify({limite:500,visiveisMax:40,paginaFinal:20,selecoesGlobais:true,rascunhoPreservado:true,convertidos:40,zip:ytPagNomes.length,foco:true,axe320:true}));
    await p.locator('#ytLimparLote').click();assert.equal(await p.locator('#ytLista .yt-item').count(),0);
    // Importação local cancelada durante a leitura do segundo arquivo.
    await p.evaluate(()=>{
      const original=File.prototype.arrayBuffer;
      File.prototype.arrayBuffer=async function(){
        if(this.name==='02-lento.txt')await new Promise(r=>setTimeout(r,1500));
        return original.call(this);
      };
      window.restaurarLeituraFicticia=()=>{File.prototype.arrayBuffer=original;delete window.restaurarLeituraFicticia;};
    });
    await p.locator('#ytFile').setInputFiles([arquivo('01-pronto.txt',Buffer.from('Primeira legenda fictícia aceita.')),arquivo('02-lento.txt',Buffer.from('Segunda não deve entrar.'))]);
    await p.waitForFunction(()=>document.querySelector('#ytProgressText').textContent.includes('02-lento.txt'));
    assert(await p.locator('#ytUsarCola').isDisabled());assert(await p.locator('#ytLimparLote').isDisabled());
    await p.locator('#ytCancelar').click();
    await p.waitForFunction(()=>document.querySelector('#ytResults').textContent.includes('Importação interrompida'));
    await p.evaluate(()=>window.restaurarLeituraFicticia());
    assert.equal(await p.locator('#ytLista .yt-item').count(),1);
    assert.match(await p.locator('#ytLista').textContent(),/01 pronto/i);
    assert(!await p.locator('#ytUsarCola').isDisabled());
    assert(await p.locator('#ytCancelar').isHidden());
    // Imported one accepted source, then conversion of that source completes.
    // Import interruption gets a separate note, not a partial conversion.
    assert.match(await p.locator('#ytImportacaoAviso').textContent(),/1 fonte\(s\) escolhida\(s\) não inspecionada/);
    await p.locator('#ytConverter').click();
    await p.waitForFunction(()=>document.querySelector('#ytProgress').hidden&&document.querySelector('#ytResults pre'));
    assert(await p.locator('#ytBatch').isVisible());assert.match(await p.locator('#ytBatchCount').textContent(),/Importação local incompleta · 1 arquivo convertido/);
    assert(!/Lote parcial/.test(await p.locator('#ytBatchCount').textContent()));
    assert(!/Conversão interrompida|Conversão com falhas/.test(await p.locator('#ytResults').textContent()));
    const umOrigem=await zipBytes('#ytZip');assert.equal(umOrigem.length,2);assert.equal(umOrigem[0][0],'LEIA-ME-importacao-incompleta.txt');
    assert.match(umOrigem[0][1],/1 fonte\(s\) escolhida\(s\) não inspecionada/);
    assert(!/02-lento|Segunda não deve entrar/.test(umOrigem[0][1]));assert.equal(umOrigem[1][1],await p.locator('#ytResults pre').textContent());
    const umOrigemJoinWait=p.waitForEvent('download');await p.locator('#ytJoin').click();const umOrigemJoin=await umOrigemJoinWait;
    assert.equal(umOrigemJoin.suggestedFilename(),'playlist-importacao-incompleta.txt');assert(fs.readFileSync(await umOrigemJoin.path(),'utf8').includes(umOrigem[0][1]));
    await p.locator('#ytLimparLote').click();assert(await p.locator('#ytImportacaoAviso').isHidden());
    // Clean one-result origin stays without collective export.
    await p.locator('#ytFile').setInputFiles(arquivo('controle-limpo.txt',Buffer.from('Legenda fictícia integral.')));
    await p.locator('#ytConverter').click();await p.waitForFunction(()=>document.querySelector('#ytProgress').hidden&&document.querySelector('#ytResults pre'));
    assert(await p.locator('#ytBatch').isHidden());assert(await p.locator('#ytImportacaoResultado').isHidden());
    await p.evaluate(()=>{
      const caixa=document.querySelector('#ytResults'),original=caixa.appendChild;
      caixa.appendChild=function(no){
        const r=original.call(this,no);
        if(no.querySelector&&no.querySelector('pre')){
          caixa.appendChild=original;const b=document.querySelector('#ytCancelar');b.click();window.ytUltimoCancelou=b.disabled;
        }
        return r;
      };
    });
    await p.locator('#ytConverter').click();
    await p.waitForFunction(()=>window.ytUltimoCancelou&&document.querySelector('#ytProgress').hidden&&document.querySelector('#ytResults pre'));
    assert(await p.locator('#ytBatch').isHidden());
    assert(!/Conversão interrompida|Conversão com falhas/.test(await p.locator('#ytResults').textContent()));
    console.log('YT_ORIGEM_LOCAL',JSON.stringify({recusadasFonte:7,recusadaEntrada:1,extensaoIgnorada:1,limiteEntrada:1,limiteFonte:1,cancelFonte:1,snapshot:true,selecao:true,tresNotas:true,origemLimpaUmSemPacote:true,origemIncompletaUmComPacote:true,bytesPreservados:true}));
    await p.locator('#ytLimparLote').click();

    // Large local JSON source: only a small original synthetic transcript
    // is admitted; the large padding is not exported. Validate exact source
    // bytes at the decoder and cancel before it sees a truncated source.
    const jsonGrandeYT=Buffer.from(JSON.stringify({tipo:'lote',padding:'X'.repeat(9*1024*1024),videos:[
      {titulo:'Grande sintético A',legenda:'Primeira legenda local do JSON fictício.'},
      {titulo:'Grande sintético B',legenda:'Segunda legenda local do JSON fictício.'}
    ]}));
    const hashGrandeYT=require('node:crypto').createHash('sha256').update(jsonGrandeYT).digest('hex');
    const pastaGrandeYT=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'pdf-ia-legenda-cooperativa-'));
    const caminhosGrandeYT=['01-anterior.txt','02-grande.lote.json','03-posterior.txt'].map(n=>path.join(pastaGrandeYT,n));
    fs.writeFileSync(caminhosGrandeYT[0],'Fonte anterior fictícia mantida.');
    fs.writeFileSync(caminhosGrandeYT[1],jsonGrandeYT);fs.writeFileSync(caminhosGrandeYT[2],'Fonte posterior fictícia.');
    try{
      await p.evaluate(()=>{
        const fatia=File.prototype.slice,original=LegendasEntrada.decodificar;
        window.leituraLegenda={fatias:[],decodificadas:[],sha:null,parar:true};
        File.prototype.slice=function(inicio,fim){if(this.name==='02-grande.lote.json')window.leituraLegenda.fatias.push([inicio,fim]);return fatia.call(this,inicio,fim);};
        LegendasEntrada.decodificar=function(bytes){
          window.leituraLegenda.decodificadas.push(bytes.length);
          if(bytes.length>4*1024*1024)crypto.subtle.digest('SHA-256',bytes).then(d=>{
            window.leituraLegenda.sha=Array.from(new Uint8Array(d),x=>x.toString(16).padStart(2,'0')).join('');
          });
          return original.call(this,bytes);
        };
        const el=document.querySelector('#ytProgressText'),obs=new MutationObserver(()=>{
          if(window.leituraLegenda.parar&&el.textContent.includes('Lendo legenda 02-grande.lote.json · 4.0 MB /')){
            window.leituraLegenda.canceladoEm=el.textContent;document.querySelector('#ytCancelar').click();
          }
        });obs.observe(el,{childList:true,characterData:true,subtree:true});
        window.restaurarLeituraLegenda=()=>{File.prototype.slice=fatia;LegendasEntrada.decodificar=original;obs.disconnect();};
      });
      await p.locator('#ytFile').setInputFiles(caminhosGrandeYT);
      await p.waitForFunction(()=>document.querySelector('#ytProgress').hidden&&document.querySelector('#ytResults').textContent.includes('Importação interrompida'));
      const interrupcao=await p.evaluate(()=>window.leituraLegenda);
      assert.match(interrupcao.canceladoEm,/Lendo legenda 02-grande.lote.json · 4.0 MB/);
      assert.deepEqual(interrupcao.fatias,[[0,4*1024*1024]]);
      assert.deepEqual(interrupcao.decodificadas,[Buffer.byteLength('Fonte anterior fictícia mantida.')]);assert.equal(interrupcao.sha,null);
      assert.equal(await p.locator('#ytLista .yt-item').count(),1);assert.match(await p.locator('#ytLista .yt-item-tit').textContent(),/01 anterior/);
      const origemGrande=await p.locator('#ytImportacaoAviso').textContent();
      assert.match(origemGrande,/2 fonte\(s\) escolhida\(s\) não inspecionada/);
      assert(!/entrada\(s\) de lote identificado|recusada/.test(origemGrande));
      assert(!/Avisos ao importar legendas/.test(await p.locator('#ytResults').textContent()));
      await p.locator('#ytConverter').click();await p.waitForFunction(()=>document.querySelector('#ytProgress').hidden&&!document.querySelector('#ytBatch').hidden);
      const exportAnterior=await zipBytes('#ytZip');assert.equal(exportAnterior.length,2);assert.equal(exportAnterior[0][0],'LEIA-ME-importacao-incompleta.txt');
      assert.match(exportAnterior[0][1],/2 fonte\(s\) escolhida\(s\) não inspecionada/);assert.match(exportAnterior[0][1],/não permite inferir quantas transcrições faltam/);
      assert.match(exportAnterior[1][1],/Fonte anterior fictícia mantida/);
      await p.locator('#ytLimparLote').click();assert(await p.locator('#ytImportacaoAviso').isHidden());
      await p.evaluate(()=>{window.leituraLegenda.parar=false;window.leituraLegenda.fatias=[];window.leituraLegenda.decodificadas=[];});
      await p.locator('#ytFile').setInputFiles(caminhosGrandeYT);
      await p.waitForFunction(()=>document.querySelector('#ytProgress').hidden&&document.querySelectorAll('#ytLista .yt-item').length===4&&window.leituraLegenda.sha);
      const inteira=await p.evaluate(()=>window.leituraLegenda);
      assert.deepEqual(inteira.fatias,[[0,4*1024*1024],[4*1024*1024,8*1024*1024],[8*1024*1024,jsonGrandeYT.length]]);
      assert.deepEqual(inteira.decodificadas,[Buffer.byteLength('Fonte anterior fictícia mantida.'),jsonGrandeYT.length,Buffer.byteLength('Fonte posterior fictícia.')]);
      assert.equal(inteira.sha,hashGrandeYT);assert(await p.locator('#ytImportacaoAviso').isHidden());
      const titulosGrande=await p.locator('#ytLista .yt-item-tit').allTextContents();assert.match(titulosGrande[0],/01 anterior/);assert.deepEqual(titulosGrande.slice(1,3),['Grande sintético A','Grande sintético B']);assert.match(titulosGrande[3],/03 posterior/);
      await p.locator('#ytConverter').click();await p.waitForFunction(()=>document.querySelector('#ytProgress').hidden&&document.querySelectorAll('#ytResults pre').length===4);
      const exportGrande=await zipBytes('#ytZip');assert.equal(exportGrande.length,4);
      assert.deepEqual(exportGrande.map(x=>x[1]),await p.locator('#ytResults pre').allTextContents());assert(!JSON.stringify(exportGrande).includes('X'.repeat(20)));
      assert.match(exportGrande[1][1],/Primeira legenda local do JSON fictício/);assert.match(exportGrande[2][1],/Segunda legenda local do JSON fictício/);
      console.log('YT_LEITURA_COOPERATIVA',JSON.stringify({bytes:jsonGrandeYT.length,fatiasCompleta:3,fatiasCancelada:1,decoderCancelado:0,fontesPendentes:2,anteriorPreservada:1,shaPreservado:true,exportados:4}));
    }finally{await p.evaluate(()=>window.restaurarLeituraLegenda());fs.rmSync(pastaGrandeYT,{recursive:true,force:true});}
    await p.locator('#ytLimparLote').click();

    // Conversão: interromper antes do primeiro, após um e após dois resultados e conferir fila/ZIP.
    const diversos=JSON.stringify({tipo:'lote',videos:Array.from({length:20},(_,i)=>({legenda:'Transcrição local número '+i+'. Café e ação.',titulo:'Ensaio '+i}))});
    await p.locator('#ytFile').setInputFiles(arquivo('cancelar.lote.json',Buffer.from(diversos)));
    await p.waitForFunction(()=>document.querySelectorAll('#ytLista .yt-item').length===20);
    await p.locator('#ytBlocos').selectOption('0');
    await p.evaluate(()=>{
      const texto=document.querySelector('#ytProgressText'),o=new MutationObserver(()=>{
        if(texto.textContent.includes('A limpar Ensaio 0')){o.disconnect();document.querySelector('#ytCancelar').click();}
      });o.observe(texto,{childList:true,subtree:true,characterData:true});
    });
    await p.locator('#ytConverter').click();
    await p.waitForFunction(()=>document.querySelector('#ytProgress').hidden&&document.querySelector('#ytResults').textContent.includes('Conversão interrompida'));
    assert.equal(await p.locator('#ytResults pre').count(),0);assert(await p.locator('#ytBatch').isHidden());
    assert.equal(await p.locator('#ytLista .yt-item').count(),20);
    await p.evaluate(()=>{
      const container=document.querySelector('#ytResults'),o=new MutationObserver(()=>{
        if(container.querySelectorAll('article pre').length>=1){o.disconnect();document.querySelector('#ytCancelar').click();}
      });o.observe(container,{childList:true});
    });
    await p.locator('#ytConverter').click();
    await p.waitForFunction(()=>document.querySelector('#ytProgress').hidden&&document.querySelector('#ytResults').textContent.includes('Conversão interrompida'));
    assert.equal(await p.locator('#ytResults pre').count(),1);assert(await p.locator('#ytBatch').isVisible());
    assert.match(await p.locator('#ytBatchCount').textContent(),/Lote parcial · 1 arquivo convertido/);
    const primeiroTexto=await p.locator('#ytResults pre').textContent(),parcialUm=await zipBytes('#ytZip');
    assert.equal(parcialUm.length,2);assert.equal(parcialUm[0][0],'LEIA-ME-lote-parcial.txt');
    assert.match(parcialUm[0][1],/1 transcrição com resultado de 20/);
    assert.match(parcialUm[0][1],/não descreve fontes não importadas/);
    assert.equal(parcialUm[1][1],primeiroTexto);
    assert(!/Ensaio 1|Transcrição local número 1/.test(JSON.stringify(parcialUm)));
    const umJoinWait=p.waitForEvent('download');await p.locator('#ytJoin').click();const umJoin=await umJoinWait;
    assert.equal(umJoin.suggestedFilename(),'playlist-parcial.txt');
    const umJoinTexto=fs.readFileSync(await umJoin.path(),'utf8');assert(umJoinTexto.includes(parcialUm[0][1]));assert(umJoinTexto.includes(primeiroTexto.replace(/^---\n[\s\S]*?\n---\n+/,'')));
    const lock=await p.evaluate(()=>{
      const container=document.querySelector('#ytResults');
      const observer=new MutationObserver(()=>{
        if(container.querySelectorAll('article pre').length>=2){
          observer.disconnect();document.querySelector('#ytCancelar').click();
        }
      });
      observer.observe(container,{childList:true});
      document.querySelector('#ytConverter').click();
      return ['#ytLista button','#ytLista input[type=checkbox]','#ytLimparLote','#ytUsarCola','#ytFile','#ytAdd'].every(q=>document.querySelector(q).disabled);
    });
    assert(lock,'Fila e entradas devem ficar bloqueadas durante conversão');
    await p.waitForFunction(()=>document.querySelector('#ytResults').textContent.includes('Conversão interrompida'));
    assert.equal(await p.locator('#ytLista .yt-item').count(),20);
    assert.equal(await p.locator('#ytResults article pre').count(),2);
    assert.match(await p.locator('#ytBatchCount').textContent(),/Lote parcial/);
    assert(!await p.locator('#ytLista input[type=checkbox]').first().isDisabled());
    const pq=p.waitForEvent('download');await p.locator('#ytZip').click();
    const parcial=await pq;assert.match(parcial.suggestedFilename(),/transcricoes-parcial-/);
    const nomes=await p.evaluate(bytes=>ReadZip.listar(new Uint8Array(bytes)).map(i=>i.nome),Array.from(fs.readFileSync(await parcial.path())));
    assert.equal(nomes.length,3);assert.equal(nomes[0],'LEIA-ME-lote-parcial.txt');
    const doisTextos=await p.locator('#ytResults article pre').allTextContents();
    const doisZip=await zipBytes('#ytZip');assert.deepEqual(doisZip.slice(1).map(x=>x[1]),doisTextos);
    assert.match(doisZip[0][1],/2 transcrições com resultado de 20/);
    const pj=p.waitForEvent('download');await p.locator('#ytJoin').click();
    const arquivoParcial=await pj;assert.equal(arquivoParcial.suggestedFilename(),'playlist-parcial.txt');
    const juntosParcial=fs.readFileSync(await arquivoParcial.path(),'utf8');
    assert.match(juntosParcial,/Playlist parcialmente convertida/);assert(juntosParcial.includes(doisZip[0][1]));
    await p.locator('#selecaoYT summary').click();await p.locator('#selecaoYT').getByRole('checkbox').first().uncheck();
    const capFiltered=await zipBytes('#ytZip');
    assert.equal(capFiltered.length,3);assert.match(capFiltered[0][1],/1 de 2 resultados convertidos/);
    assert.match(capFiltered[0][1],/2 de 20 arquivos com resultado/);
    assert.equal(capFiltered[1][0],'LEIA-ME-lote-parcial.txt');assert.equal(capFiltered[1][1],doisZip[0][1]);
    assert(!capFiltered.some(x=>x[0]===nomes[1]));assert(capFiltered.some(x=>x[0]===nomes[2]));assert.equal(capFiltered[2][1],doisTextos[1]);
    assert(!/Ensaio 0|Transcrição local número 0/.test(JSON.stringify(capFiltered)));

    await p.locator('#ytConverter').click();
    await p.waitForFunction(()=>document.querySelector('#ytProgress').hidden&&document.querySelectorAll('#ytResults article pre').length===20);
    assert(!/Lote parcial/.test(await p.locator('#ytBatchCount').textContent()));
    assert.match(await p.locator('#selecaoYT summary').textContent(),/20 de 20 resultados/);
    assert.equal(await p.locator('#selecaoYT input:checked').count(),20);
    const completosYT=await zipBytes('#ytZip');assert.equal(completosYT.length,20);assert(!completosYT.some(x=>x[0].startsWith('LEIA-ME-')));
    assert.deepEqual(completosYT.map(x=>x[1]),await p.locator('#ytResults article pre').allTextContents());
    console.log('YT_LOTE_PARCIAL',JSON.stringify({zeroSemPacote:true,umParcial:parcialUm.length,doisParciais:doisZip.length,selecaoParcial:capFiltered.length,completos:completosYT.length,umCompletoSemPacote:true,bytesIndividuaisPreservados:true}));

    assert(!/Conversão interrompida/.test(await p.locator('#ytResults').textContent()));
    await p.locator('#ytLimparLote').click();
    // Falha de uma entrada também produz pacote parcial, não um lote completo.
    await p.locator('#ytFile').setInputFiles([
      arquivo('ok1.txt',Buffer.from('Primeira legenda fictícia.')),
      arquivo('ok2.txt',Buffer.from('Segunda legenda fictícia.')),
      arquivo('sem-fala.json3',Buffer.from('{"events":[null]}'))
    ]);
    await p.waitForFunction(()=>document.querySelectorAll('#ytLista .yt-item').length===3);
    await p.locator('#ytConverter').click();
    await p.waitForFunction(()=>document.querySelector('#ytResults').textContent.includes('Conversão com falhas'));
    assert.equal(await p.locator('#ytResults article pre').count(),2);
    assert.match(await p.locator('#ytBatchCount').textContent(),/Lote parcial/);
    assert.match(await p.locator('#ytResults').textContent(),/2 de 3/);
    const parcialFalha=await zipBytes('#ytZip');assert.equal(parcialFalha.length,3);
    assert.match(parcialFalha[0][1],/2 transcrições com resultado de 3/);
    assert(!/sem-fala/.test(parcialFalha[0][1]));
    await p.locator('#ytLimparLote').click();
    // All navigation intercepted: invalid origins never open; direct input uses canonical HTTPS.
    await p.evaluate(()=>{window.__actualOpen=window.open;window.__openCalls=[];window.open=(...args)=>{window.__openCalls.push(args);return null;};});
    const mobileOpen=await p.locator('#ytUrlCel').isVisible(),linkInput=p.locator(mobileOpen?'#ytUrlCel':'#ytUrl'),linkOpen=p.locator(mobileOpen?'#ytAbrirCel':'#ytAbrir');
    for(const bad of ['https://notyoutube.com/watch?v=abcdefghijk','https://www.youtube.com/watch?v=abcdefghijk&v=lmnopqrstuv','https://youtu.be/abcdefghijkZZ']){
      await linkInput.fill(bad);await linkOpen.click();assert.equal(await p.evaluate(()=>window.__openCalls.length),0);
    }
    await linkInput.fill('youtube.com/watch?v=abcdefghijk&feature=NAO_ENVIAR');await linkOpen.click();
    assert.deepEqual(await p.evaluate(()=>window.__openCalls),[['https://www.youtube.com/watch?v=abcdefghijk','_blank','noopener,noreferrer']]);
    await p.evaluate(()=>{window.open=window.__actualOpen;delete window.__actualOpen;delete window.__openCalls;});
    if(!(await p.locator('#ytUrl2').isVisible()))await p.locator('.yt-outras > summary').click();
    for(const bad of ['https://example.invalid/(https://youtu.be/abcdefghijk)','https://youtu.be/abcdefghijkZZ','https://www.youtube.com/watch?v=abcdefghijk&v=lmnopqrstuv']){
      await p.locator('#ytUrl2').fill(bad);await p.locator('#ytAdd').click();
      assert.equal(await p.locator('#ytLista .yt-item').count(),0);
    }
    await p.locator('#ytUrl2').fill('');
    // Repetidor preexisting; all requests replaced with a local stub, even offline.
    await p.evaluate(()=>{
      window.__realFetch=window.fetch;window.__proxyCalls=[];window.__proxyMode='bulk';
      window.fetch=async(u,o)=>{
        const url=new URL(u);if(url.hostname!=='repetidor.invalid')throw Error('unexpected non-stub fetch');
        window.__proxyCalls.push({url:u,method:o.method,credentials:o.credentials,redirect:o.redirect,referrerPolicy:o.referrerPolicy,cache:o.cache});
        const source=new URL(url.searchParams.get('url'));
        if(window.__proxyMode==='bad')return new Response(JSON.stringify({legenda:'NAO ACEITAR'}),{status:500,headers:{'content-type':'application/json'}});
        if(window.__proxyMode==='badPlaylist')return new Response(JSON.stringify({tipo:'playlist',videos:[{videoId:'invalid'}]}),{headers:{'content-type':'application/json'}});
        if(window.__proxyMode==='goodPlaylist')return new Response(JSON.stringify({tipo:'playlist',videos:[{videoId:'lmnopqrstuv'},{videoId:'lmnopqrstuv'},{videoId:'xyzabcdefgh'}]}),{headers:{'content-type':'application/json'}});
        if(source.searchParams.get('v')==='abcdefghijk')return new Response('Legenda sintética aceita.',{headers:{'content-type':'text/plain'}});
        return new Promise((_,reject)=>o.signal.addEventListener('abort',()=>reject(Error('aborted')),{once:true}));
      };
    });
    await p.locator('#aba-pro').click();await p.locator('#proRepetidor').fill('https://repetidor.invalid/?url={url}&lang={lang}');await p.locator('#proGuardar').click();
    await p.locator('#aba-yt').click();if(!(await p.locator('#ytUrl2').isVisible()))await p.locator('.yt-outras > summary').click();
    await p.locator('#ytUrl2').fill('https://www.youtube.com/watch?v=abcdefghijk&feature=NAO_ENVIAR '+ 'https://youtu.be/lmnopqrstuv https://youtu.be/xyzabcdefgh');
    await p.locator('#ytAdd').click();assert.equal(await p.locator('#ytLista .yt-item').count(),3);
    assert.equal(await p.evaluate(()=>window.__proxyCalls.length),0);
    await p.locator('#ytBuscarTudo').click();
    await p.waitForFunction(()=>window.__proxyCalls.length===2);
    assert(await p.locator('#ytCancelar').isVisible());assert(await p.locator('#ytLimparLote').isDisabled());
    const callArgs=await p.evaluate(()=>window.__proxyCalls);
    assert.equal(callArgs[0].credentials,'omit');assert.equal(callArgs[0].redirect,'error');assert.equal(callArgs[0].referrerPolicy,'no-referrer');assert.equal(callArgs[0].cache,'no-store');
    assert(!JSON.stringify(callArgs).includes('NAO_ENVIAR'));
    assert(!JSON.stringify(callArgs).includes('Legenda sintética aceita'));
    await p.locator('#ytCancelar').click();await p.waitForFunction(()=>document.querySelector('#ytProgress').hidden);
    assert.equal(await p.evaluate(()=>window.__proxyCalls.length),2);
    assert.equal(await p.locator('#ytLista textarea').count(),2);assert.match(await p.locator('#ytResumo').textContent(),/1 com transcrição/);
    await p.locator('#ytConverter').click();await p.waitForFunction(()=>document.querySelector('#ytProgress').hidden&&document.querySelector('#ytResults pre'));
    assert.match(await p.locator('#ytResults pre').textContent(),/Legenda sintética aceita/);
    await p.locator('#ytLimparLote').click();
    await p.evaluate(()=>{window.__proxyMode='bad';});
    await p.locator('#ytUrl2').fill('https://youtu.be/abcdefghijk');await p.locator('#ytAdd').click();
    await p.getByRole('button',{name:'Buscar pelo repetidor',exact:true}).click();
    await p.waitForFunction(()=>document.querySelector('#ytProgress').hidden);
    assert.equal(await p.locator('#ytLista textarea').count(),1);assert.equal(await p.locator('#ytLista textarea').inputValue(),'');
    await p.locator('#ytLimparLote').click();
    await p.evaluate(()=>{window.__proxyMode='badPlaylist';});
    await p.locator('#ytUrl2').fill('https://www.youtube.com/playlist?list=PLabcdefghijklm');await p.locator('#ytAdd').click();
    await p.getByRole('button',{name:'Abrir a playlist em vídeos'}).click();await p.waitForFunction(()=>document.querySelector('#ytProgress').hidden);
    assert.equal(await p.locator('#ytLista .yt-item').count(),1);assert(await p.getByRole('button',{name:'Abrir a playlist em vídeos'}).isVisible());
    await p.evaluate(()=>{window.__proxyMode='goodPlaylist';});
    await p.getByRole('button',{name:'Abrir a playlist em vídeos'}).click();await p.waitForFunction(()=>document.querySelector('#ytProgress').hidden);
    assert.equal(await p.locator('#ytLista .yt-item').count(),2);assert.equal(await p.locator('#ytLista textarea').count(),2);
    await p.locator('#ytLimparLote').click();
    await p.locator('#aba-pro').click();await p.locator('#proApagar').click();await p.locator('#aba-yt').click();
    await p.evaluate(()=>{window.fetch=window.__realFetch;delete window.__realFetch;delete window.__proxyCalls;delete window.__proxyMode;});
    // Local paste admission: use a small synthetic quota to avoid huge browser allocations.
    await p.evaluate(()=>{
      window.__admitirOriginal=LegendasEntrada.admitir;window.__lerOriginal=Legendas.ler;
      window.__invalidParse=0;
      LegendasEntrada.admitir=(n,c,t)=>{if(c+t.length>60)throw Error('Limite sintético de caracteres');return window.__admitirOriginal(n,c,t);};
      Legendas.ler=(t)=>{if(t.includes('MARCADOR_INVALIDO')||t.includes('\u0000'))window.__invalidParse++;return window.__lerOriginal(t);};
    });
    if(!(await p.locator('#ytCola').isVisible()))await p.locator('.yt-outras > summary').click();
    const badDraft='MARCADOR_INVALIDO '+ 'x'.repeat(80);
    await p.locator('#ytCola').fill(badDraft);await p.locator('#ytUsarCola').click();
    assert.equal(await p.locator('#ytCola').inputValue(),badDraft);assert.equal(await p.locator('#ytLista .yt-item').count(),0);
    await p.evaluate(()=>{document.querySelector('#ytCola').value='a\u0000b';});
    await p.locator('#ytUsarCola').click();assert.equal(await p.locator('#ytLista .yt-item').count(),0);
    assert.equal(await p.locator('#ytCola').inputValue(),'a\u0000b');
    assert.equal(await p.evaluate(()=>window.__invalidParse),0);
    await p.locator('#ytCola').fill('Primeira fala fictícia.');await p.locator('#ytUsarCola').click();
    assert.equal(await p.locator('#ytCola').inputValue(),'');assert.equal(await p.locator('#ytLista .yt-item.pronto').count(),1);
    if(!(await p.locator('#ytUrl2').isVisible()))await p.locator('.yt-outras > summary').click();
    await p.locator('#ytUrl2').fill('https://youtu.be/abcdefghijk https://youtu.be/lmnopqrstuv');await p.locator('#ytAdd').click();
    assert.equal(await p.locator('#ytLista .yt-item').count(),3);
    let draft=p.locator('#ytLista textarea').first();await draft.fill(badDraft);await draft.press('Tab');
    assert.equal(await draft.inputValue(),badDraft);assert.equal(await draft.getAttribute('aria-invalid'),'true');
    assert.match(await p.locator('#ytLista .yt-item-erro:visible').textContent(),/rascunho continua nesta caixa/);
    const otherFmt=await p.locator('input[name=ytFmt][value=txt]').isChecked()?'md':'txt';
    await p.locator('input[name=ytFmt][value='+otherFmt+']').check();
    draft=p.locator('#ytLista textarea').first();assert.equal(await draft.inputValue(),badDraft);assert.equal(await draft.getAttribute('aria-invalid'),'true');
    const secondDraft=p.locator('#ytLista textarea').nth(1);await secondDraft.fill('Outra fala.');await secondDraft.press('Tab');
    assert.equal(await p.locator('#ytLista .yt-item.pronto').count(),2);assert.equal(await p.locator('#ytLista textarea').count(),1);
    assert.equal(await p.locator('#ytLista textarea').inputValue(),badDraft);
    await p.locator('#ytConverter').click();await p.waitForFunction(()=>document.querySelector('#ytProgress').hidden&&document.querySelectorAll('#ytResults article pre').length===2);
    const earlierResults=await p.locator('#ytResults article pre').allTextContents();
    assert(earlierResults.every(t=>!t.includes('MARCADOR_INVALIDO')));
    assert.equal(await p.locator('#ytLista textarea').inputValue(),badDraft);
    assert.equal(await p.evaluate(()=>window.__invalidParse),0);
    const cachedPrivate=await p.evaluate(()=>JSON.stringify({local:{...localStorage},session:{...sessionStorage}}));assert(!cachedPrivate.includes('MARCADOR_INVALIDO'));
    draft=p.locator('#ytLista textarea');await draft.fill('Corrigido.');await draft.press('Tab');
    assert.equal(await p.locator('#ytLista .yt-item.pronto').count(),3);assert.equal(await p.locator('#ytLista textarea').count(),0);
    await p.evaluate(()=>{window.__preflight=LegendasEntrada.validarLote;LegendasEntrada.validarLote=()=>{throw Error('Preflight sintético');};});
    await p.locator('#ytConverter').click();assert(await p.locator('#ytProgress').isHidden());
    assert.deepEqual(await p.locator('#ytResults article pre').allTextContents(),earlierResults);
    await p.evaluate(()=>{LegendasEntrada.validarLote=window.__preflight;delete window.__preflight;});
    await p.locator('#ytConverter').click();await p.waitForFunction(()=>document.querySelector('#ytProgress').hidden&&document.querySelectorAll('#ytResults article pre').length===3);
    assert.match((await p.locator('#ytResults article pre').allTextContents()).join(' '),/Corrigido/);
    await p.locator('#ytLimparLote').click();
    await p.locator('#ytUrl2').fill('https://www.youtube.com/playlist?list=PLabcdefghijklm');await p.locator('#ytAdd').click();
    await p.locator('#ytCola').fill('Avulsa, não pertence à playlist.');await p.locator('#ytUsarCola').click();
    assert.equal(await p.locator('#ytLista .yt-item').count(),2);assert.equal(await p.locator('#ytLista .yt-item.pronto').count(),1);
    assert(await p.getByRole('button',{name:'Configure um repetidor para abrir a playlist'}).isVisible());
    await p.locator('#ytUrl2').fill('https://youtu.be/abcdefghijk');await p.locator('#ytAdd').click();
    draft=p.locator('#ytLista textarea');await draft.fill(badDraft);await draft.press('Tab');
    assert.equal(await draft.inputValue(),badDraft);
    await p.evaluate(()=>{LegendasEntrada.admitir=window.__admitirOriginal;Legendas.ler=window.__lerOriginal;});
    await p.reload();assert.equal(await p.locator('#versaoApp').textContent(),'91');
    assert.equal(await p.locator('#ytLista .yt-item').count(),0);assert.equal(await p.locator('#ytCola').inputValue(),'');
    assert(!JSON.stringify(await p.evaluate(()=>({...localStorage}))).includes('MARCADOR_INVALIDO'));
    console.log('Colagem local: limite/Unicode antes de parser, rascunho intacto em redraw, exclusão de conversão, correção, preflight preserva resultados e reload sem persistência.');
    // UI list redraws reuse metadata, not parsed text; explicit conversion still parses original.
    await p.locator('#aba-yt').click();
    await p.evaluate(()=>{window.__originalSummaryParse=Legendas.ler;window.__summaryParses=0;
      Legendas.ler=(...args)=>{window.__summaryParses++;return window.__originalSummaryParse(...args);};});
    const srtCache='1\n00:00:00,000 --> 00:00:01,000\nTexto sintético A.';
    const plainCache='Outra fala sintética com café e 😀.';
    await p.locator('#ytCola').fill(srtCache);await p.locator('#ytUsarCola').click();
    await p.locator('#ytCola').fill(plainCache);await p.locator('#ytUsarCola').click();
    assert.equal(await p.evaluate(()=>window.__summaryParses),2);
    const metaBefore=await p.locator('#ytLista .yt-item-sub').allTextContents();
    assert.match(metaBefore[0],/^srt · /);assert.match(metaBefore[1],/^texto · /);
    for(let i=0;i<8;i++){
      const v=await p.locator('input[name=ytFmt][value=txt]').isChecked()?'md':'txt';
      await p.locator('input[name=ytFmt][value='+v+']').check();
    }
    assert.deepEqual(await p.locator('#ytLista .yt-item-sub').allTextContents(),metaBefore);
    assert.equal(await p.evaluate(()=>window.__summaryParses),2);
    await p.locator('#ytConverter').click();await p.waitForFunction(()=>document.querySelector('#ytProgress').hidden&&document.querySelectorAll('#ytResults article pre').length===2);
    assert.equal(await p.evaluate(()=>window.__summaryParses),4); // actual conversion still reads full text
    assert.match((await p.locator('#ytResults article pre').allTextContents()).join(' '),/Texto sintético A/);
    assert.match((await p.locator('#ytResults article pre').allTextContents()).join(' '),/Outra fala sintética/);
    await p.locator('#ytLista .yt-item-x').first().click();
    assert.equal(await p.evaluate(()=>window.__summaryParses),4);
    assert.deepEqual(await p.locator('#ytLista .yt-item-sub').allTextContents(),[metaBefore[1]]);
    await p.locator('#ytCola').fill('Texto novo na fila.');await p.locator('#ytUsarCola').click();
    assert.equal(await p.evaluate(()=>window.__summaryParses),5);
    await p.locator('#ytFile').setInputFiles({name:'cache-ficticio.srt',mimeType:'text/plain',buffer:Buffer.from(srtCache)});
    await p.waitForFunction(()=>document.querySelector('#ytProgress').hidden&&document.querySelectorAll('#ytLista .yt-item').length===3);
    assert.equal(await p.evaluate(()=>window.__summaryParses),6);
    assert.match(await p.locator('#ytLista .yt-item-sub').last().textContent(),/^srt · /);
    const novoFmt=await p.locator('input[name=ytFmt][value=txt]').isChecked()?'md':'txt';
    await p.locator('input[name=ytFmt][value='+novoFmt+']').check();assert.equal(await p.evaluate(()=>window.__summaryParses),6);
    await p.locator('#ytLimparLote').click();await p.locator('#ytCola').fill(srtCache);await p.locator('#ytUsarCola').click();
    assert.equal(await p.evaluate(()=>window.__summaryParses),7); // new item, no reuse of removed item
    await p.locator('#ytLimparLote').click();await p.evaluate(()=>{Legendas.ler=window.__originalSummaryParse;delete window.__originalSummaryParse;delete window.__summaryParses;});
    console.log('Cache resumo UI: dois parses na admissão, oito redraws sem reparsing, conversão real +2, retirada/novo arquivo/novo item sem resumo antigo.');
    // Strict temporal framing changes only source attribution, not preview/export.
    await p.locator('#ytFile').setInputFiles([
      {name:'a-neg.srt',mimeType:'text/plain',buffer:Buffer.from('1\n-00:01.000 --> 00:02.000\nReferência negativa sintética.\n')},
      {name:'b-duplo.ttml',mimeType:'text/plain',buffer:Buffer.from('<tt><p begin="1s" begin="9s" end="10s">Referência dupla sintética.</p></tt>')},
      {name:'c-pseudo.ttml',mimeType:'text/plain',buffer:Buffer.from('<tt><p data-begin="1s" end="2s">Referência de atributo sintética.</p></tt>')},
      {name:'d-valido.vtt',mimeType:'text/plain',buffer:Buffer.from('WEBVTT\n\n00:01.500 --> 00:03.250 line:90% position:50%,center align:center\nReferência confirmada sintética.\n')}
    ]);
    await p.waitForFunction(()=>document.querySelector('#ytProgress').hidden&&document.querySelectorAll('#ytLista .yt-item').length===4);
    await p.locator('#ytConverter').click();await p.waitForFunction(()=>document.querySelector('#ytProgress').hidden&&document.querySelectorAll('#ytResults article pre').length===4);
    const framingBefore=await p.locator('#ytResults article pre').allTextContents(),framingZip=await zipBytes('#ytZip');
    const globalFraming=p.locator('#buscaLoteYT');await globalFraming.locator('summary').click();
    const gf=globalFraming.getByRole('searchbox',{name:'Palavra ou frase'});await gf.fill('Referência');await gf.press('Enter');
    const gfStatus=globalFraming.locator('.busca-status');
    await gfStatus.filter({hasText:'Ocorrência 1 de 4'}).waitFor();
    for(let i=0;i<4;i++){
      assert.match(await gfStatus.textContent(),i<3?/Tempo de origem não atribuído/:/0:01,500–0:03,250/);
      if(i<3)await globalFraming.getByRole('button',{name:'Próxima ocorrência'}).click();
    }
    for(const [phrase,valid] of [['Referência negativa sintética',false],['Referência dupla sintética',false],['Referência de atributo sintética',false],['Referência confirmada sintética',true]]){
      const card=p.locator('#ytResults article').filter({hasText:phrase});await card.locator('.busca-resultado summary').click();
      const q=card.getByRole('searchbox',{name:'Palavra ou frase'});await q.fill(phrase);await q.press('Enter');
      await card.locator('.busca-status').filter({hasText:valid?'0:01,500–0:03,250':'Tempo de origem não atribuído'}).waitFor();
      assert.equal(await card.locator('.busca-trecho mark').textContent(),phrase);
    }
    assert.deepEqual(await p.locator('#ytResults article pre').allTextContents(),framingBefore);
    assert.deepEqual(await zipBytes('#ytZip'),framingZip);
    await p.locator('#ytLimparLote').click();
    console.log('Origem temporal estrita browser: negativo/TTML duplicado/pseudo sem tempo, VTT settings confirmado, busca global e individual, preview/ZIP intactos.');
    // Known VTT/TTML malformed timestamp fields do not certify search origin.
    await p.locator('#ytFile').setInputFiles([
      {name:'a-malformado.vtt',mimeType:'text/plain',buffer:Buffer.from('WEBVTT\n\n0:1.1 --> 0:2.2\nCampo curto fictício.\n')},
      {name:'b-virgula.vtt',mimeType:'text/plain',buffer:Buffer.from('WEBVTT\n\n00:01,000 --> 00:02,000\nCampo vírgula fictício.\n')},
      {name:'c-relogio.ttml',mimeType:'text/plain',buffer:Buffer.from('<tt><p begin="1:2" end="1:3">Campo XML fictício.</p></tt>')},
      {name:'d-confirmado.vtt',mimeType:'text/plain',buffer:Buffer.from('WEBVTT\n\n00:59.999 --> 01:00.000\nCampo válido fictício.\n')}
    ]);
    await p.waitForFunction(()=>document.querySelector('#ytProgress').hidden&&document.querySelectorAll('#ytLista .yt-item').length===4);
    await p.locator('#ytConverter').click();await p.waitForFunction(()=>document.querySelector('#ytProgress').hidden&&document.querySelectorAll('#ytResults article pre').length===4);
    const campoBefore=await p.locator('#ytResults article pre').allTextContents(),campoZip=await zipBytes('#ytZip');
    const gc=p.locator('#buscaLoteYT');await gc.locator('summary').click();const gci=gc.getByRole('searchbox',{name:'Palavra ou frase'});await gci.fill('Campo');await gci.press('Enter');
    const gcStatus=gc.locator('.busca-status');await gcStatus.filter({hasText:'Ocorrência 1 de 4'}).waitFor();
    for(let i=0;i<4;i++){
      assert.match(await gcStatus.textContent(),i<3?/Tempo de origem não atribuído/:/0:59,999–1:00/);
      if(i<3)await gc.getByRole('button',{name:'Próxima ocorrência'}).click();
    }
    for(const [phrase,valid] of [['Campo curto fictício',false],['Campo vírgula fictício',false],['Campo XML fictício',false],['Campo válido fictício',true]]){
      const card=p.locator('#ytResults article').filter({hasText:phrase});await card.locator('.busca-resultado summary').click();
      const q=card.getByRole('searchbox',{name:'Palavra ou frase'});await q.fill(phrase);await q.press('Enter');
      await card.locator('.busca-status').filter({hasText:valid?'0:59,999–1:00':'Tempo de origem não atribuído'}).waitFor();
      assert.equal(await card.locator('.busca-trecho mark').textContent(),phrase);
    }
    assert.deepEqual(await p.locator('#ytResults article pre').allTextContents(),campoBefore);
    assert.deepEqual(await zipBytes('#ytZip'),campoZip);
    await p.locator('#ytLimparLote').click();
    // JSON3 decoded Unicode validation across main paste, draft, file bundle and response.
    const badEscaped=String.raw`{"events":[{"tStartMs":0,"dDurationMs":1000,"segs":[{"utf8":"A\ud800B"}]}]}`;
    const badEscapedNul=String.raw`{"events":[{"tStartMs":0,"dDurationMs":1000,"segs":[{"utf8":"A\u0000B"}]}]}`;
    const goodEscaped=String.raw`{"events":[{"tStartMs":0,"dDurationMs":1000,"segs":[{"utf8":"A\ud83d\ude00B"}]}]}`;
    if(!(await p.locator('#ytCola').isVisible()))await p.locator('.yt-outras > summary').click();
    await p.locator('#ytCola').fill(badEscaped);await p.locator('#ytUsarCola').click();
    assert.equal(await p.locator('#ytCola').inputValue(),badEscaped);assert.equal(await p.locator('#ytLista .yt-item').count(),0);
    await p.locator('#ytCola').fill(goodEscaped);await p.locator('#ytUsarCola').click();
    await p.locator('#ytConverter').click();await p.waitForFunction(()=>document.querySelector('#ytProgress').hidden&&document.querySelector('#ytResults pre'));
    const goodUnicodeBefore=await p.locator('#ytResults pre').textContent();
    assert(goodUnicodeBefore.includes('A😀B'));assert(!goodUnicodeBefore.includes('�'));
    await p.locator('#ytCola').fill(badEscapedNul);await p.locator('#ytUsarCola').click();
    assert.equal(await p.locator('#ytCola').inputValue(),badEscapedNul);assert.equal(await p.locator('#ytLista .yt-item.pronto').count(),1);
    assert.equal(await p.locator('#ytResults pre').textContent(),goodUnicodeBefore);
    if(!(await p.locator('#ytUrl2').isVisible()))await p.locator('.yt-outras > summary').click();
    await p.locator('#ytUrl2').fill('https://youtu.be/abcdefghijk');await p.locator('#ytAdd').click();
    let unicodeDraft=p.locator('#ytLista textarea');await unicodeDraft.fill(badEscaped);await unicodeDraft.press('Tab');
    assert.equal(await unicodeDraft.inputValue(),badEscaped);assert.equal(await unicodeDraft.getAttribute('aria-invalid'),'true');
    assert.match(await p.locator('#ytLista .yt-item-erro:visible').textContent(),/JSON3.*Unicode inválido/);
    const uFmt=await p.locator('input[name=ytFmt][value=txt]').isChecked()?'md':'txt';
    await p.locator('input[name=ytFmt][value='+uFmt+']').check();
    unicodeDraft=p.locator('#ytLista textarea');assert.equal(await unicodeDraft.inputValue(),badEscaped);
    await unicodeDraft.fill(goodEscaped);await unicodeDraft.press('Tab');
    assert.equal(await p.locator('#ytLista .yt-item.pronto').count(),2);
    await p.locator('#ytConverter').click();await p.waitForFunction(()=>document.querySelector('#ytProgress').hidden&&document.querySelectorAll('#ytResults article pre').length===2);
    assert((await p.locator('#ytResults article pre').allTextContents()).every(t=>t.includes('A😀B')&&!t.includes('�')));
    await p.locator('#ytLimparLote').click();await p.locator('#ytLimparCola').click();
    const unicodeBundle=JSON.stringify({tipo:'lote',videos:[
      {videoId:'abcdefghijk',titulo:'Inválido sintético',legenda:badEscaped},
      {videoId:'lmnopqrstuv',titulo:'Válido sintético',legenda:goodEscaped}]});
    await p.locator('#ytFile').setInputFiles([
      {name:'unicode-lote.lote.json',mimeType:'application/json',buffer:Buffer.from(unicodeBundle)},
      {name:'unicode-nul.json3',mimeType:'application/json',buffer:Buffer.from(badEscapedNul)}
    ]);
    await p.waitForFunction(()=>document.querySelector('#ytProgress').hidden&&document.querySelectorAll('#ytLista .yt-item').length===1&&document.querySelector('#ytResults').textContent.includes('Avisos ao importar legendas'));
    assert.match(await p.locator('#ytResults').textContent(),/Unicode inválido/);assert.match(await p.locator('#ytResults').textContent(),/NUL/);
    await p.locator('#ytConverter').click();await p.waitForFunction(()=>document.querySelector('#ytProgress').hidden&&document.querySelector('#ytResults pre'));
    assert((await p.locator('#ytResults pre').textContent()).includes('A😀B'));assert(!(await p.locator('#ytResults pre').textContent()).includes('�'));
    await p.locator('#ytLimparLote').click();
    await p.evaluate(({bad,good})=>{
      window.__fetchUnicode=window.fetch;window.__unicodeCount=0;
      const replies=[bad,JSON.stringify({tipo:'video',legenda:bad}),good];
      window.fetch=async(u,o)=>{if(new URL(u).hostname!=='repetidor.invalid')throw Error('unexpected non-stub fetch');
        return new Response(replies[window.__unicodeCount++],{headers:{'content-type':'application/json'}});};
    },{bad:badEscaped,good:goodEscaped});
    await p.locator('#aba-pro').click();await p.locator('#proRepetidor').fill('https://repetidor.invalid/?url={url}');await p.locator('#proGuardar').click();await p.locator('#aba-yt').click();
    if(!(await p.locator('#ytUrl2').isVisible()))await p.locator('.yt-outras > summary').click();
    await p.locator('#ytUrl2').fill('https://youtu.be/abcdefghijk');await p.locator('#ytAdd').click();
    for(let i=0;i<2;i++){
      await p.getByRole('button',{name:'Buscar pelo repetidor',exact:true}).click();await p.waitForFunction(()=>document.querySelector('#ytProgress').hidden);
      assert.equal(await p.locator('#ytLista .yt-item.pronto').count(),0);assert.equal(await p.locator('#ytLista textarea').inputValue(),'');
    }
    await p.getByRole('button',{name:'Buscar pelo repetidor',exact:true}).click();await p.waitForFunction(()=>document.querySelector('#ytProgress').hidden);
    assert.equal(await p.locator('#ytLista .yt-item.pronto').count(),1);assert.equal(await p.evaluate(()=>window.__unicodeCount),3);
    await p.locator('#ytConverter').click();await p.waitForFunction(()=>document.querySelector('#ytProgress').hidden&&document.querySelector('#ytResults pre'));
    assert((await p.locator('#ytResults pre').textContent()).includes('A😀B'));assert(!(await p.locator('#ytResults pre').textContent()).includes('�'));
    await p.locator('#ytLimparLote').click();await p.locator('#aba-pro').click();await p.locator('#proApagar').click();
    await p.evaluate(()=>{window.fetch=window.__fetchUnicode;delete window.__fetchUnicode;delete window.__unicodeCount;});
    console.log('Unicode JSON3 browser: escapes inválidos não entram em colagem/draft/arquivo/lote/raw/wrapper, resultados prévios mantidos, par emoji intacto, stubs sem rede.');
    assert.deepEqual(errors,[]);
    console.log('Repetidor: somente clique, URL canônica, cancelou segundo de três sem terceiro pedido, HTTP e playlist inválidos sem mutação, dedup e conversão offline, stub sem rede.');
    console.log('Chromium 390px: app irmão preservado, reabertura offline, PDF e transcrição sintéticos aprovados.');
  }finally{if(b)await b.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
