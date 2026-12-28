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
const VERSAO = 'pdf-ia-v20';
const PREFIXO = 'pdf-ia-v';
const ESSENCIAIS = [
  './', './index.html', './manifest.webmanifest', './icone-192.png',
  './icone-512.png', './icone-mascara.png'
];
const ESCOPO = new URL(self.registration.scope);
const INDEX = new URL('./index.html', ESCOPO).href;
const FIXOS = new Set(ESSENCIAIS.slice(2).map(url => new URL(url, ESCOPO).href));

self.addEventListener('install', (evento) => {
  evento.waitUntil(caches.open(VERSAO)
    // Só conclui a instalação se houver uma cópia válida da página principal.
    .then(async cache => {
      await cache.add(INDEX);
      await Promise.all(ESSENCIAIS.filter(url => url !== './index.html')
        .map(url => cache.add(url).catch(() => null)));
    })
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (evento) => {
  evento.waitUntil(caches.keys()
    // O armazenamento é partilhado por TODOS os apps deste domínio.
    .then(nomes => Promise.all(nomes.filter(n => n.startsWith(PREFIXO) && n !== VERSAO)
      .map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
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
      const cache = await caches.open(VERSAO);
      try {
        const resposta = await fetch(pedido);
        if (resposta.ok && !resposta.redirected && /text\/html/i.test(resposta.headers.get('content-type') || '')) {
          await cache.put(INDEX, resposta.clone());
        }
        if (resposta.status >= 500) return (await cache.match(INDEX)) || resposta;
        return resposta;
      } catch (erro) {
        const salva = await cache.match(INDEX);
        if (salva) return salva;
        throw erro;
      }
    })());
    return;
  }

  // Não cachear pedidos arbitrários (serviços irmãos, repetidores, documentos).
  const ocr = url.pathname.startsWith(new URL('ocr/', ESCOPO).pathname);
  if (!FIXOS.has(semConsulta) && !ocr) return;
  evento.respondWith((async () => {
    const cache = await caches.open(VERSAO);
    const salva = await cache.match(pedido);
    if (salva) return salva;
    const resposta = await fetch(pedido);
    if (resposta.ok && !resposta.redirected) await cache.put(pedido, resposta.clone());
    return resposta;
  })());
});
