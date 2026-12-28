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
const VERSAO = 'pdf-ia-v82';
const PREFIXO = 'pdf-ia-v';
// Incrementar somente se algum recurso OCR mudar; o código da app pode atualizar sem perder o modelo.
const CACHE_OCR = 'pdf-ia-ocr-r1';
const OCR_LEGADO = new Set(['pdf-ia-v20','pdf-ia-v21']);
const ARQUIVOS_OCR = ['ocr/imagens.js','ocr/por.traineddata.gz','ocr/tesseract-core-lstm.wasm.js',
  'ocr/tesseract-core-simd-lstm.wasm.js','ocr/tesseract.min.js','ocr/worker.min.js'];
const ESSENCIAIS = [
  './', './index.html', './manifest.webmanifest', './icone-192.png',
  './icone-512.png', './icone-mascara.png'
];
const ESCOPO = new URL(self.registration.scope);
const INDEX = new URL('./index.html', ESCOPO).href;
const FIXOS = new Set(ESSENCIAIS.slice(2).map(url => new URL(url, ESCOPO).href));
const OCR_URLS = new Set(ARQUIVOS_OCR.map(url => new URL(url, ESCOPO).href));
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
    const nomes=await caches.keys();
    // As versões 20 e 21 possuem os mesmos ficheiros OCR; migrar só os recursos conhecidos,
    // nunca documentos ou respostas arbitrárias, antes de remover as caches antigas.
    const ocr=await caches.open(CACHE_OCR);
    for(const nome of nomes.filter(n=>OCR_LEGADO.has(n)).reverse()){
      const antiga=await caches.open(nome);
      for(const pedido of await antiga.keys()){
        const u=new URL(pedido.url);
        if(!OCR_URLS.has(u.origin+u.pathname) || await ocr.match(pedido)) continue;
        const resposta=await antiga.match(pedido);
        if(resposta && resposta.ok && !resposta.redirected) await ocr.put(pedido,resposta);
      }
    }
    // O armazenamento é partilhado por TODOS os apps deste domínio.
    await Promise.all(nomes.filter(n => (n.startsWith(PREFIXO) && n !== VERSAO) ||
      (n.startsWith('pdf-ia-ocr-') && n!==CACHE_OCR)).map(n => caches.delete(n)));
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
  const ocr = OCR_URLS.has(semConsulta);
  if (!FIXOS.has(semConsulta) && !ocr) return;
  evento.respondWith((async () => {
    let cache = null;
    try {
      cache = await caches.open(ocr?CACHE_OCR:VERSAO);
      const salva = await cache.match(pedido);
      if (salva) return salva;
    } catch (_) {}
    const resposta = await fetch(pedido);
    if (cache && resposta.ok && !resposta.redirected) {
      try { await cache.put(pedido, resposta.clone()); } catch (_) {}
    }
    return resposta;
  })());
});
