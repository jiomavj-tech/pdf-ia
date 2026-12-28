/* Service worker do PDF → IA.

   Serve para a aplicação abrir sem rede depois de instalada. Nada mais:
   não observa, não envia, não guarda documentos do utilizador.

   Estratégia deliberada, por causa de uma armadilha conhecida: um service
   worker que serve primeiro da cache faz a página velha continuar a
   aparecer depois de publicada uma correção, e o sintoma é
   indistinguível de um erro no código.

     - Navegação (o HTML): rede primeiro, cache só se a rede falhar.
       Com ligação, vê-se sempre a versão publicada.
     - Ficheiros fixos (ícones, manifesto): cache primeiro, com
       atualização em segundo plano. Mudam raramente.

   Ao mudar a aplicação, incrementar VERSAO: as caches antigas são
   apagadas no activate.
*/

// Ao incrementar, atualizar também o número mostrado no rodapé do index.html
// (elemento #versaoApp): é por ele que se vê qual a versão a correr.
const VERSAO = 'pdf-ia-v89';
const PREFIXO = 'pdf-ia-v';
// Alterar este manifesto de integridade e revisar o cache quando um ativo OCR mudar.
// Não são hashes de documentos: apenas dos seis arquivos distribuídos pelo app.
const CACHE_OCR = 'pdf-ia-ocr-r2';
const OCR_LEGADO = ['pdf-ia-ocr-r1','pdf-ia-v21','pdf-ia-v20'];
const ARQUIVOS_OCR = {
  'ocr/imagens.js': {bytes:124486, sha:'f75fe98c14528cb6a6390949e406cff281a804a3ef16a227a174768b66ff4962'},
  'ocr/por.traineddata.gz': {bytes:1004345, sha:'78112166ee9a83bd0485b069e5af74cea3f323732b403da8ebb312ed9251229f'},
  'ocr/tesseract-core-lstm.wasm.js': {bytes:3938277, sha:'8f04aa0cc81e7bde33f80e92fa01a7a665f0b4884d098acf5de9c7104a11dfaa'},
  'ocr/tesseract-core-simd-lstm.wasm.js': {bytes:3938657, sha:'ce20eda9533cbed1e6c2b4276fbae1e0adc61b6754b5513084be601787b457cf'},
  'ocr/tesseract.min.js': {bytes:66695, sha:'a8e29918d098b2b06e1012bdaeffb4aec0445c5d5654709023e0bd1f442a80e8'},
  'ocr/worker.min.js': {bytes:123724, sha:'aca1229639fc9907d86f96e825955a2b7c5716d17f3bc3acd71f9c7ab66181fc'}
};
const ESSENCIAIS = [
  './', './index.html', './manifest.webmanifest', './icone-192.png',
  './icone-512.png', './icone-mascara.png'
];
const ESCOPO = new URL(self.registration.scope);
const INDEX = new URL('./index.html', ESCOPO).href;
const FIXOS = new Set(ESSENCIAIS.slice(2).map(url => new URL(url, ESCOPO).href));
const OCR_URLS = new Map(Object.entries(ARQUIVOS_OCR).map(([url,meta]) => [new URL(url, ESCOPO).href,meta]));
// Validar o shell antes de gravar o fallback. Não é validação de integridade
// criptográfica; impede erros HTML e versões desencontradas de substituírem
// a cópia offline. A rede continua soberana quando disponível.
const NUMERO_VERSAO = VERSAO.slice(PREFIXO.length);
async function shellValido(resposta) {
  if(!resposta || !resposta.ok || resposta.redirected ||
      !/text\/html/i.test(resposta.headers.get('content-type') || '')) return false;
  try {
    const texto = await resposta.clone().text();
    return texto.includes('<b id="versaoApp">'+NUMERO_VERSAO+'</b>') &&
      texto.includes('id="btnConverter"') && texto.includes('id="ytConverter"');
  } catch (_) { return false; }
}


// Validar tamanho e bytes de um ativo conhecido, tanto de cache quanto da rede.
// Leitura limitada ao tamanho esperado; nunca ler arquivos pessoais/arbitrários.
async function ocrValido(resposta,meta) {
  if(!resposta || !resposta.ok || resposta.redirected || !meta) return false;
  let leitor;
  try {
    const bytes=new Uint8Array(meta.bytes);
    leitor=resposta.clone().body.getReader();
    let pos=0;
    while(true){
      const parte=await leitor.read();
      if(parte.done) break;
      if(pos+parte.value.length>bytes.length){leitor.cancel().catch(()=>{});return false;}
      bytes.set(parte.value,pos);pos+=parte.value.length;
    }
    if(pos!==bytes.length) return false;
    const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
    const sha=Array.from(digest,b=>b.toString(16).padStart(2,'0')).join('');
    return sha===meta.sha;
  } catch (_) {
    if(leitor) leitor.cancel().catch(()=>{});
    return false;
  } finally {
    if(leitor) leitor.releaseLock();
  }
}
function recusarOCR(){
  return new Response('Recurso OCR recusado: a integridade não pôde ser confirmada.',
    {status:503,headers:{'content-type':'text/plain;charset=utf-8','cache-control':'no-store'}});
}


self.addEventListener('install', (evento) => {
  evento.waitUntil(caches.open(VERSAO)
    // Só conclui a instalação se houver uma cópia válida da página principal.
    .then(async cache => {
      const resposta=await fetch(INDEX,{cache:'reload'});
      if(!await shellValido(resposta)) throw new Error('Shell offline inválido ou de outra versão');
      await cache.put(INDEX,resposta);
      await Promise.all(ESSENCIAIS.filter(url => url !== './index.html')
        .map(url => cache.add(url).catch(() => null)));
    })
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (evento) => {
  evento.waitUntil((async () => {
    let nomes;
    try { nomes=await caches.keys(); } catch (_) { await self.clients.claim();return; }
    // Migrar somente ativos OCR reconhecidos, com bytes exatos. Não há fetch
    // na ativação. Se o cache falhar, preservamos os legados para tentar depois.
    let migrou=true;
    try {
      const ocr=await caches.open(CACHE_OCR);
      for(const nome of OCR_LEGADO.filter(n=>nomes.includes(n))){
        const antiga=await caches.open(nome);
        for(const pedido of await antiga.keys()){
          const u=new URL(pedido.url),meta=OCR_URLS.get(u.origin+u.pathname);
          if(!meta || await ocrValido(await ocr.match(pedido),meta)) continue;
          const resposta=await antiga.match(pedido);
          if(await ocrValido(resposta,meta)) await ocr.put(pedido,resposta);
        }
      }
    } catch (_) {migrou=false;}
    // O armazenamento é partilhado por TODOS os apps deste domínio.
    await Promise.all(nomes.filter(n => (n.startsWith(PREFIXO) && n !== VERSAO) ||
      (n.startsWith('pdf-ia-ocr-') && n!==CACHE_OCR))
      .filter(n=>migrou||!OCR_LEGADO.includes(n)).map(n => caches.delete(n).catch(()=>{})));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (evento) => {
  const pedido = evento.request;
  if (pedido.method !== 'GET') return;
  const url = new URL(pedido.url);
  if (url.origin !== ESCOPO.origin || !url.pathname.startsWith(ESCOPO.pathname)) return;
  const semConsulta = url.origin + url.pathname;
  const raiz = semConsulta === ESCOPO.href || semConsulta === INDEX;
  const navegacao = pedido.mode === 'navigate' || pedido.destination === 'document';

  if (navegacao) {
    // Não devolver o app para URLs de outros documentos ou subaplicativos.
    if (!raiz) return;
    evento.respondWith((async () => {
      let cache = null;
      try { cache = await caches.open(VERSAO); } catch (_) {}
      async function fallback() {
        try { return cache ? await cache.match(INDEX) : null; }
        catch (_) { return null; }
      }
      try {
        const resposta = await fetch(pedido);
        if (cache && await shellValido(resposta)) {
          try { await cache.put(INDEX, resposta.clone()); } catch (_) {}
        }
        if (resposta.status >= 500) return (await fallback()) || resposta;
        return resposta;
      } catch (erro) {
        const salva = await fallback();
        if (salva) return salva;
        throw erro;
      }
    })());
    return;
  }

  // Não cachear pedidos arbitrários (serviços irmãos, repetidores, documentos).
  const ocr = OCR_URLS.get(semConsulta);
  if (!FIXOS.has(semConsulta) && !ocr) return;
  evento.respondWith((async () => {
    let cache = null;
    try {
      cache = await caches.open(ocr?CACHE_OCR:VERSAO);
      const salva = await cache.match(pedido);
      if (salva) {
        if(!ocr || await ocrValido(salva,ocr))return salva;
        try { await cache.delete(pedido); } catch (_) {}
      }
    } catch (_) {}
    // Migração pode ter ficado incompleta por quota: ler cópia legada
    // ainda válida, sem depender de conseguir duplicá-la no cache novo.
    if(ocr){
      try {
        const nomes=await caches.keys();
        for(const nome of OCR_LEGADO.filter(n=>nomes.includes(n))){
          const antiga=await (await caches.open(nome)).match(pedido);
          if(await ocrValido(antiga,ocr)){
            if(cache)try{await cache.put(pedido,antiga.clone());}catch(_){}
            return antiga;
          }
        }
      } catch (_) {}
    }
    // Não repetir um 200 inválido da cache HTTP do navegador na nova tentativa.
    const resposta = await fetch(pedido,ocr?{cache:"no-store"}:undefined);
    if(ocr && !await ocrValido(resposta,ocr)){
      if(resposta.body)resposta.body.cancel().catch(()=>{});
      return recusarOCR();
    }
    if (cache && resposta.ok && !resposta.redirected) {
      try { await cache.put(pedido, resposta.clone()); } catch (_) {}
    }
    return resposta;
  })());
});
