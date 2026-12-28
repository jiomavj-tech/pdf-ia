// Independent synthetic text-resize/reflow + keyboard/reduced-motion audit.
const {chromium}=require('playwright');
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),failures=[];
const probe=process.env.REFLOW_PROBE==='1';
function verify(ok,label,detail){if(!ok){failures.push({label,detail});console.log('REFLOW_FINDING',JSON.stringify({label,detail}));}}
async function scale(p){
 await p.evaluate(()=>{
  // Text-only stress: double every absolute font-size declaration while
  // preserving relative/inherited font sizes and media rules. Not physical OS font zoom.
  if(!window.__textScaleStyles){
   window.__textScaleStyles=new WeakSet();
   const walk=rules=>{for(const rule of rules){if(rule.style){const v=rule.style.getPropertyValue('font-size');if(v&&(/px$/.test(v)||/^clamp\(/.test(v)))rule.style.setProperty('font-size','calc(2 * ('+v+'))',rule.style.getPropertyPriority('font-size'));}if(rule.cssRules)walk(rule.cssRules);}};
   for(const sheet of document.styleSheets)try{walk(sheet.cssRules)}catch(e){}
  }
  for(const el of document.querySelectorAll('[style]'))if(!window.__textScaleStyles.has(el)){
   window.__textScaleStyles.add(el);
   const v=el.style.getPropertyValue('font-size');if(v&&/px$/.test(v))el.style.setProperty('font-size','calc(2 * ('+v+'))',el.style.getPropertyPriority('font-size'));
  }
 });
}
async function state(p,width,large,label){
 if(large)await scale(p);
 const info=await p.evaluate(w=>{
  const bad=[];
  for(const e of document.querySelectorAll('body *')){
   if(!e.getClientRects().length||getComputedStyle(e).visibility==='hidden')continue;
   const r=e.getBoundingClientRect();
   if(r.width>0&&(r.right>w+1||r.left< -1)&&bad.length<16)bad.push({el:e.tagName+'#'+e.id+'.'+(typeof e.className==='string'?e.className:''),left:Math.round(r.left),right:Math.round(r.right),width:Math.round(r.width),text:e.textContent.trim().slice(0,45)});
  }
  return {inner:innerWidth,client:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,font:getComputedStyle(document.querySelector('.lede')).fontSize,bad,focused:document.activeElement.id||document.activeElement.className};
 },width);
 verify(info.scroll<=width+1,label+' horizontal reflow',info);
 if(large)verify(info.font==='30px',label+' text resize applied',info.font);
 console.log('REFLOW_STATE',JSON.stringify({label,width,large,scroll:info.scroll,font:info.font,focused:info.focused}));
}
(async()=>{
 const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost');if(!u.pathname.startsWith('/pdf-ia/')){res.writeHead(404);res.end();return}const f=path.join(root,u.pathname.slice('/pdf-ia/'.length)||'index.html');if(!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);res.end();return}res.setHeader('content-type',f.endsWith('.html')?'text/html':f.endsWith('.js')?'application/javascript':f.endsWith('.png')?'image/png':'application/octet-stream');res.end(fs.readFileSync(f));});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
 let b;try{
  b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
  const f=await b.newPage();await f.setContent('<h1>Texto exclusivo reflow</h1><p>PDF fictício de acessibilidade, não real.</p>');const pdf=await f.pdf();await f.close();
  for(const width of [320,390])for(const large of [false,true]){
   const tag=width+'px '+(large?'200%':'100%');
   const c=await b.newContext({viewport:{width,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce',userAgent:'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/134.0 Mobile Safari/537.36'});
   await c.route('**/*',r=>r.request().url().startsWith(url+'/')?r.continue():r.abort());
   await c.addInitScript(()=>{try{Object.defineProperty(navigator,'share',{value:undefined,configurable:true})}catch(e){}});
   const p=await c.newPage();await p.goto(url+'/pdf-ia/');await p.evaluate(()=>navigator.serviceWorker.ready);
   await p.waitForFunction(()=>navigator.serviceWorker.controller!==null);
   await state(p,width,large,tag+' PDF inicial');
   await p.locator('#btnShare').focus();await p.keyboard.press('Enter');await state(p,width,large,tag+' compartilhar');
   if(await p.locator('#shareMenu').isVisible()){await p.keyboard.press('Escape');verify(await p.evaluate(()=>document.activeElement.id==='btnShare'),tag+' share Escape foco',await p.evaluate(()=>document.activeElement.id));}
   await p.locator('#file').setInputFiles([{name:'nome-ficticio-muito-longo-para-auditoria-de-reflow-A.pdf',mimeType:'application/pdf',buffer:pdf},{name:'nome-ficticio-muito-longo-para-auditoria-de-reflow-B.pdf',mimeType:'application/pdf',buffer:pdf}]);
   await p.waitForFunction(()=>document.querySelectorAll('#filaLista li').length===2);
   await state(p,width,large,tag+' PDF fila');
   await p.locator('#btnConverter').focus();await p.keyboard.press('Enter');await p.waitForFunction(()=>document.querySelectorAll('#results article pre').length===2&&document.querySelector('#progress').hidden);
   const gs=p.locator('#buscaLotePDF');await gs.locator('summary').focus();await p.keyboard.press('Enter');const q=gs.getByRole('searchbox',{name:'Palavra ou frase'});await q.fill('exclusivo reflow');await q.press('Enter');await gs.locator('.busca-trecho mark').waitFor();
   await p.locator('#selecaoPDF summary').focus();await p.keyboard.press('Enter');
   await state(p,width,large,tag+' PDF lote seleção busca');
   await p.locator('#filaLista .fila-x').first().focus();await p.keyboard.press('Enter');
   verify(await p.evaluate(()=>document.activeElement.classList.contains('fila-x')),tag+' PDF retirar item foco',await p.evaluate(()=>document.activeElement.id||document.activeElement.tagName));
   await p.locator('#filaLimpar').focus();await p.keyboard.press('Enter');
   verify(await p.evaluate(()=>document.activeElement.id==='file'),tag+' PDF limpar foco entrada',await p.evaluate(()=>document.activeElement.id||document.activeElement.tagName));
   await p.locator('#aba-pdf').focus();await p.keyboard.press('ArrowRight');verify(await p.evaluate(()=>document.activeElement.id==='aba-yt'),tag+' tab seta',await p.evaluate(()=>document.activeElement.id));
   if(!(await p.locator('#ytCola').isVisible())){await p.locator('.yt-outras>summary').focus();await p.keyboard.press('Enter');}
   await state(p,width,large,tag+' legenda inicial');
   await p.locator('#ytFile').setInputFiles([{name:'transcricao-ficticia-com-nome-muito-comprido-A.srt',mimeType:'text/plain',buffer:Buffer.from('1\n00:00:01,000 --> 00:00:03,000\nReferência exclusiva reflow.\n')},{name:'transcricao-ficticia-com-nome-muito-comprido-B.srt',mimeType:'text/plain',buffer:Buffer.from('1\n00:00:04,000 --> 00:00:06,000\nOutra referência exclusiva reflow.\n')}]);
   await p.waitForFunction(()=>document.querySelectorAll('#ytLista .yt-item').length===2&&document.querySelector('#ytProgress').hidden);
   await state(p,width,large,tag+' legenda fila');
   await p.locator('#ytConverter').focus();await p.keyboard.press('Enter');await p.waitForFunction(()=>document.querySelectorAll('#ytResults article pre').length===2&&document.querySelector('#ytProgress').hidden);
   const ys=p.locator('#buscaLoteYT');await ys.locator('summary').focus();await p.keyboard.press('Enter');const yq=ys.getByRole('searchbox',{name:'Palavra ou frase'});await yq.fill('exclusiva reflow');await yq.press('Enter');await ys.locator('.busca-trecho mark').waitFor();
   await p.locator('#selecaoYT summary').focus();await p.keyboard.press('Enter');
   await state(p,width,large,tag+' legenda lote seleção busca');
   await p.locator('#ytLista .yt-item-x').first().focus();await p.keyboard.press('Enter');
   verify(await p.evaluate(()=>document.activeElement.classList.contains('yt-item-x')),tag+' legenda retirar foco',await p.evaluate(()=>document.activeElement.id||document.activeElement.tagName));
   await p.locator('#ytLimparLote').focus();await p.keyboard.press('Enter');verify(await p.evaluate(()=>document.activeElement.id==='ytFile'),tag+' legenda limpar foco entrada',await p.evaluate(()=>document.activeElement.id||document.activeElement.tagName));
   await p.locator('#aba-yt').focus();await p.keyboard.press('End');verify(await p.evaluate(()=>document.activeElement.id==='aba-pro'),tag+' tab End',await p.evaluate(()=>document.activeElement.id));
   await state(p,width,large,tag+' profissional');
   await p.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
   const issues=await p.evaluate(async()=>{const a=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}});return a.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)}));});
   verify(!issues.length,tag+' axe profissional',issues);
   verify(await p.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches&&getComputedStyle(document.querySelector('.tile')).transitionDuration==='0s'),tag+' reduced-motion transição','');
   await c.close();
  }
  const desktop=await b.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});const pp=await desktop.newPage();await pp.goto(url+'/pdf-ia/');
  await pp.locator('#dz').hover();verify(await pp.locator('#dz').evaluate(e=>getComputedStyle(e).transform==='none'),'reduced-motion tile hover',await pp.locator('#dz').evaluate(e=>getComputedStyle(e).transform));
  await desktop.close();
  console.log('REFLOW_SUMMARY',JSON.stringify(failures));if(!probe)assert.deepEqual(failures,[]);
 }finally{if(b)await b.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
