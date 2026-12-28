# Repetidor de legendas

Serviço pequeno que vai buscar ao YouTube a legenda de um vídeo, ou a lista de
vídeos de uma playlist, e devolve tudo ao conversor com os cabeçalhos que o
navegador exige. Um ficheiro, sem dependências.

Com ele ligado, o separador **YouTube** passa a funcionar assim: colar o link →
**Buscar** → **Converter**. Sem ele, é preciso colar a transcrição à mão — o que
continua a funcionar e continua a ser o modo por omissão.

## Porque é preciso

A página do conversor não consegue falar com o YouTube. A página `/watch` não
devolve cabeçalho CORS nenhum, e o endereço antigo de legendas
(`/api/timedtext`) responde vazio desde que passou a exigir parâmetros
assinados. Qualquer navegador bloqueia as duas coisas. Um serviço do lado do
servidor não tem essa limitação, e é ele que devolve o CORS.

## Antes de configurar, leia isto

O repetidor é opcional. A interface atual só aceita URL HTTPS válida,
sem credencial embutida, e só faz busca quando a pessoa pede explicitamente.
O pedido contém a URL YouTube canônica escolhida e idioma, não documentos
ou transcrições já importadas. O serviço configurado recebe esses dados;
considere sua política de privacidade e autorização de acesso às legendas.

O acesso às legendas pode falhar se o provedor não as disponibilizar ou negar
o pedido. O serviço histórico usa vários clientes e cache; isso não garante
disponibilidade. O conversor informa falhas, oferece cancelamento e limita
cada pedido. A conversão local não depende do repetidor.

## Correr no seu computador (desenvolvimento)

```bash
node repetidor/local.mjs
```

O script escuta **HTTP no loopback** (`127.0.0.1:8787`). É mantido para
desenvolvimento e **não é aceito diretamente pela interface atual**, que
exige HTTPS. Não desative a segurança do navegador nem exponha o servidor
local para contornar essa restrição.

## Configuração do Worker existente

A pasta preserva o `wrangler.toml` e o código do Worker. Para operadores que
já administram uma implantação autorizada, o fluxo de manutenção previsto é
`wrangler deploy` no diretório `repetidor/`, com conta e ambiente próprios.
Confira as condições do serviço antes de implantar; não há promessa de
gratuidade. No app, use apenas o endereço HTTPS autorizado do serviço:

```
https://SEU-WORKER.workers.dev/?url={url}
```

O endereço é salvo como preferência no navegador; não inclua senhas ou
chaves secretas. O código histórico inclui suporte opcional a cookie de
sessão, mas a conversão de documentos/transcrições não precisa disso.
Não compartilhe sessões autenticadas nem configure credenciais para
contornar restrições de acesso. Os testes do conversor usam somente
respostas simuladas, sem chamar o serviço real.

## O que devolve

`GET /?url=<endereço do YouTube>&lang=pt`

Vídeo:

```json
{ "tipo": "video", "videoId": "...", "titulo": "...", "canal": "...",
  "duracao": 1193, "idioma": "pt", "automatica": true,
  "idiomas": [{ "codigo": "pt", "nome": "Português", "automatica": true }],
  "formato": "json3", "legenda": "..." }
```

Playlist:

```json
{ "tipo": "playlist", "playlist": "PL...", "titulo": "...",
  "videos": [{ "videoId": "...", "titulo": "...", "duracao": 54 }] }
```

Erro:

```json
{ "erro": "texto explicativo", "codigo": "youtube-bloqueou" }
```

Códigos: `endereco-invalido`, `sem-url`, `sem-legenda`, `indisponivel`,
`youtube-bloqueou`, `legenda-falhou`, `legenda-vazia`, `playlist-vazia`,
`youtube-recusou`.

O conversor também aceita um repetidor que devolva apenas o texto da legenda,
sem JSON — só perde o título, o canal e a expansão de playlist.

## Segurança

Só aceita identificadores de vídeo e de playlist do YouTube, extraídos por
expressão regular do que vem no parâmetro. **Não repete endereço arbitrário** —
sem isso seria um proxy aberto, e qualquer pessoa o usaria para alcançar redes
privadas a partir do seu Worker.

O que fica exposto é a lista de vídeos que você converte. Se isso incomodar,
corra-o em casa em vez de o publicar.

## Limites

- Playlist: 200 vídeos por pedido, em até 12 páginas.
- Vídeo privado, apagado ou com restrição de idade não tem como ser lido.
- Vídeo sem legenda nenhuma publicada devolve `sem-legenda` — não há o que
  converter, e nenhum repetidor resolve isso.
