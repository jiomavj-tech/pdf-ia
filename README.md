# PDF → IA — offline

Converte PDFs e transcrições de vídeo em texto puro (`.txt`) ou Markdown (`.md`)
**dentro do navegador, sem enviar os arquivos ou transcrições importados**. A conversão
não requer conta nem servidor de processamento.

É possível usar no celular ou computador, inclusive em modo avião após carregar e
guardar o app. Ao abrir online, o navegador pode buscar o aplicativo e atualizações;
o OCR opcional baixa seu leitor/modelo deste mesmo site na primeira utilização.
O repetidor opcional envia somente o endereço YouTube confirmado e o idioma mediante
ação explícita de busca/playlist, nunca os PDFs ou transcrições já importadas.
Abrir links externos leva aos respectivos sites. Preferências podem ficar no navegador;
arquivos da fila, rascunhos, consultas e resultados não são persistidos pelo conversor.
Baixe ou copie o que quiser guardar antes de fechar ou atualizar. Não coloque chaves
secretas ou senhas no endereço do repetidor.

Três separadores:

| Separador | O que faz |
|---|---|
| **PDF** | Um ou muitos PDFs, uma pasta ou um `.zip` viram `.txt` ou `.md` |
| **YouTube** | Legenda de vídeo ou de playlist vira Markdown limpo e etiquetado, com um atalho que a vai buscar |
| **Nível profissional** | Regula a limpeza da fala e a estruturação da saída |

## Para que serve

Mandar um PDF para uma IA custa caro porque o arquivo carrega fontes, imagens e estrutura
que o modelo não precisa. Extrair o texto antes reduz muito o tamanho — e o Markdown ainda
preserva títulos, listas e tabelas, que ajudam o modelo a entender o documento.

## Como usar — PDF

Abra a página, escolha os PDFs (ou uma pasta inteira), confira a lista e aperte **Converter**.

- **Escolher PDFs** — um ou vários de uma vez
- **Escolher pasta** — pega todo PDF lá dentro, inclusive em subpastas
- **Arquivo .zip** — abre o zip e converte os PDFs de dentro
  (é o caminho no iPhone, onde o Safari não deixa escolher pastas)

Antes de converter, a lista de espera deixa remover arquivos, ordenar por nome e ir somando
mais. Depois, cada PDF vira um arquivo separado, com opção de baixar tudo num `.zip`
ou juntar num arquivo só.

### Opções

| Opção | O que faz |
|---|---|
| `.txt` / `.md` | Texto puro ou Markdown com títulos, listas e tabelas |
| Intervalo de páginas | Converte só um trecho, por exemplo `1-5, 12` |
| Juntar parágrafos | Emenda linhas quebradas no meio da frase (só `.txt`) |
| Marcar número de página | Insere uma marca a cada página |
| Enxugar espaços | Remove espaçamento excessivo |
| Limpar cabeçalhos e rodapés | Remove o título corrente e o «Página 3 de 40» repetidos |
| Dividir em blocos | Reparte a saída em ficheiros de ~8, 32 ou 100 mil tokens |
| Ler páginas escaneadas (OCR) | Reconhece o texto das páginas que são imagem — veja abaixo |

### Páginas escaneadas (OCR)

Um PDF que é uma fotografia da página não tem texto nenhum lá dentro — não há o que
extrair. Ligando **Ler páginas escaneadas**, o app tira a imagem de cada página sem texto
e reconhece-a.

A decisão é **por página, não por arquivo**: num contrato com trinta páginas geradas por
computador e duas assinadas e digitalizadas, só essas duas passam pelo OCR. As outras
seguem pelo caminho de extração nativa, normalmente mais rápido. Texto nativo também
pode ter glifos/ordem de leitura incertos; confira o original.

**Da primeira vez precisa de rede.** O motor e o modelo de português (~5 MB) vêm deste
mesmo site, da pasta [`ocr/`](ocr/) — nunca de um CDN. Depois de descarregados ficam na
cache e o OCR passa a funcionar em modo avião como o resto. O documento continua sem sair
do aparelho: o que desce é o leitor, não sobe nada. Enquanto a opção estiver desligada, ou
enquanto nenhuma página precisar dela, o conversor não solicita recursos OCR.
A navegação online ainda pode buscar arquivos do aplicativo e verificar atualizações.

**É lento.** Conte alguns segundos por página. Um documento escaneado de cem páginas leva
minutos, e o botão de cancelar continua a funcionar durante todo esse tempo.

**E erra.** O que sai depende da digitalização:

| Sai bem | Sai mal |
|---|---|
| Texto de corpo, impresso, com bom contraste | Letra decorativa, manuscrita ou de pincel |
| Digitalização direita, a 200 dpi ou mais | Fotografia de página torta, escura ou de baixa resolução |
| Página de uma ou duas colunas | Infográfico com caixas e colunas encavalitadas |
| | Setas, marcas e símbolos, que viram letras trocadas |

**Formatos de imagem que abre.** JPEG e imagens sem compressão, que são a maioria; e
também **CCITT G3/G4** (o formato do fax, comum em arquivo digitalizado dos anos 90 e
2000) e **JBIG2** (usado por digitalizadores que apertam o ficheiro ao máximo). Fica de
fora o JPEG 2000, que só o Safari abre. Quando não consegue, o app diz porquê em vez de
devolver uma página vazia sem explicação.

**A folha é montada como o PDF manda.** Se a página tem `/Rotate`, é rodada antes de ler;
se o digitalizador a partiu em tiras horizontais, as tiras são recompostas; se a matriz
inverte a imagem, a inversão é respeitada. Sem isto uma página girada ia de lado para o
reconhecimento e voltava em disparate.

O app separa as colunas antes de montar o texto, e deita fora as palavras em que o
reconhecimento tem pouca confiança — é o que evita que as ilustrações virem linhas de
disparate. Ainda assim, **confira o resultado antes de confiar nele.** O `.txt` sai melhor
que o `.md`: a estrutura do Markdown depende do tamanho da letra, que num digitalizado é
uma estimativa.

Um aviso no cartão de cada arquivo diz quantas páginas passaram pelo OCR.

### Limpeza para IA

Três coisas que gastam tokens e confundem modelos, tratadas automaticamente:

**Cabeçalhos e rodapés repetidos.** Detetados por repetição nas primeiras e últimas
linhas de cada página. Para não apagar conteúdo, exige três condições: tamanho de letra
não maior que o corpo (um título de secção é maior e sobrevive), mesma altura na página, e
presença em pelo menos 60% das folhas. Os dígitos só são normalizados em linhas com até 25
caracteres — o suficiente para «Página 1 de 6» igualar «Página 5 de 6», sem colapsar
frases de corpo que apenas diferem num número. O app diz quantas linhas removeu, e a opção
pode ser desligada.

**Palavras cortadas por hífen.** O padrão conservador mantém hífens visíveis em
compostos e só junta quebras por hífen suave (U+00AD) quando a geometria permite.
O modo original mantém hífens e quebras detectadas; o modo heurístico tenta retirar
hífens de quebra, mas pode confundir um composto verdadeiro com palavra separada.
Nenhum modo corrige ortografia por adivinhação.

**Divisão em blocos.** Os cortes caem em fronteiras de parágrafo, nunca no meio de uma
frase, e só se parte à força um parágrafo maior que o bloco inteiro. Cada ficheiro leva no
topo o nome do documento e a posição (`bloco 2 de 7`), para o modelo saber o que está a
ler. Sai um `.zip` com as partes.

## Como usar — YouTube

Três passos, e o caminho muda conforme o aparelho — o app deteta sozinho.

**No computador:**

1. **Instale o atalho.** Arraste o botão amarelo para a barra de favoritos. Só a primeira vez.
2. **Abra o vídeo e clique no favorito.** Cole o link no campo e aperte *Abrir*; na página que
   abrir, clique no favorito. Ele baixa um ficheiro com a legenda.
3. **Traga o ficheiro para cá** e escolha `.txt` ou `.md`.

**No telemóvel** não há barra de favoritos nem como arrastar, por isso o atalho sai da frente:

1. **Copie a transcrição no YouTube.** Toque na descrição, role até *Mostrar transcrição*,
   segure no texto, selecione tudo e copie.
2. **Cole na caixa.**
3. **Escolha `.txt` ou `.md` e converta.**

`.txt` é o padrão porque o destino habitual é alimentar outra IA, e aí cada token conta. A economia de tamanho varia com o conteúdo e o formato. O `.md` permite
metadados YAML e estruturação; as secções por peixe, local e técnica pertencem apenas ao
perfil de pesca selecionado explicitamente, não ao perfil geral de estudo.

**Colar o link não chega, e isto é uma regra do navegador.** O YouTube proíbe esta página de
baixar a legenda; o atalho consegue porque roda dentro do YouTube. O campo de link serve para
abrir o vídeo — não para buscar nada.

### Detalhes



Cole o link do vídeo (ou da playlist, ou vários links de uma vez, um por linha), depois cole
a transcrição de cada um. No YouTube ela sai em **…mais → Mostrar transcrição**, selecionar
tudo e copiar. Também aceita ficheiros de legenda largados na página: `.srt`, `.vtt`,
`.json3`, `.srv3`, `.ttml` e `.sbv`, vários ao mesmo tempo — é o caminho para uma playlist
inteira de uma vez.

Cada vídeo sai num `.md` próprio, com nome previsível (`titulo-do-video-ID.md`). Vários
saem num `.zip`, ou juntos num ficheiro só — e aí os cabeçalhos YAML de cada um dão lugar
a secções, porque num ficheiro só o primeiro cabeçalho seria lido.

### O atalho «Pegar do YouTube» — o caminho sem instalar nada

No separador do YouTube há um botão amarelo para arrastar até à barra de favoritos. Depois,
em qualquer vídeo, um clique nesse favorito guarda a legenda num ficheiro e copia-a.

É o caminho recomendado, e resolve os dois problemas de uma vez. O conversor não pode falar
com o YouTube por causa do CORS; um repetidor em servidor pode, mas apanha «faça login para
confirmar que você não é um bot» porque vem de datacenter. O atalho corre **dentro da página
do vídeo**: está na origem `youtube.com`, por isso não há CORS pelo meio, e leva a sessão de
quem está a ver, que é precisamente o que falta ao servidor.

O ficheiro sai com o identificador no nome (`… [bdh0XH21QBs].pt.json3`), e é daí que o
conversor tira sozinho o endereço do vídeo e os carimbos de tempo clicáveis.

**Numa playlist** o atalho percorre os vídeos, um de cada vez, e guarda tudo num ficheiro
`.lote.json` — largado no conversor, volta a abrir-se em itens separados, cada um com o seu
título, canal e duração. Vai num ficheiro só de propósito: com um download por vídeo, o
navegador bloqueia ao terceiro. Um vídeo sem legenda é saltado e contado no fim, em vez de
parar a playlist. O teto é de 60 vídeos por vez, com uma pausa entre pedidos: em paralelo o
YouTube corta com 429 e perde-se a playlist inteira em vez de um vídeo.

Estando a ver um vídeo que pertence a uma playlist, ele pergunta qual dos dois quer.

A fonte do atalho é [`repetidor/bookmarklet.js`](repetidor/bookmarklet.js). A página não
guarda uma cópia minificada: monta o endereço do favorito a partir dessa mesma fonte, para
não haver duas versões a divergir.

No telemóvel dá mais trabalho — não há barra de favoritos, e é preciso criar o favorito à
mão e colar o endereço.

### Colar a legenda, ou deixar o repetidor buscá-la

Por omissão a legenda vem de si, porque o navegador não consegue ir buscá-la sozinho: a
página do vídeo não devolve cabeçalho CORS nenhum, e o endereço antigo de legendas
(`/api/timedtext`) responde vazio desde que o YouTube passou a exigir parâmetros
assinados. Qualquer página que tente é bloqueada.

Com o **repetidor** ligado (pasta [`repetidor/`](repetidor/)), o fluxo passa a ser colar o
link → **Buscar** → **Converter**, e um endereço de playlist abre-se sozinho na lista de
vídeos, quando a resposta traz identificadores e metadados válidos. O aplicativo
aceita somente endereço HTTPS válido, sem credenciais embutidas, de um repetidor
autorizado e configurado pelo usuário. O script de desenvolvimento
`repetidor/local.mjs` escuta HTTP local e não é aceito diretamente pela interface
atual. Não é preciso instalar/configurar serviço para importar e converter arquivos.

O campo do repetidor vem vazio. Sem ação explícita de busca/playlist, o conversor
não chama o repetidor; a conversão permanece local. Abrir online pode buscar arquivos
estáticos do app e atualizações.

O [README do repetidor](repetidor/README.md) descreve o serviço existente. A
disponibilidade de legendas e o acesso pelo provedor podem falhar; a interface
informa a falha, aplica limites/timeout e permite cancelar. Use legendas que você
tem autorização para acessar e importar. A conversão local continua disponível
sem repetidor, sem credenciais e sem depender de um serviço externo.

## Nível profissional

Fala não é texto escrito: repete-se, não tem pontuação e vem embrulhada em pedidos de
inscrição. Este separador regula as quatro passagens que desfazem isso.

**Sobreposição.** As legendas automáticas vêm em rolo — cada bloco repete o fim do
anterior. A junção compara palavra a palavra, não carácter, senão colava `pesca` com `r`.

**Parágrafos pela pausa.** Sem pontuação, o único sinal de fronteira que a legenda dá é o
silêncio: uma pausa de 2,2 s abre parágrafo. Sem tempos nenhuns, corta-se por tamanho.

**Chamadas de canal e patrocínio.** São 34 padrões — «se inscreve», «deixa o like», «ativa
o sininho», «link na descrição», «patrocinado por», «use o cupom», «fala galera», «até o
próximo vídeo» — escritos com e sem acento, porque a legenda automática troca as grafias
sem critério.

A regra que manda em tudo: **uma frase apanhada por um destes padrões mas que fala de pesca
não é deitada fora.** Apara-se só o pedido e o resto fica. «Deixa o like e amarra o anzol
com nó cego» perde o pedido e mantém o nó. Cortar a frase inteira seria pior do que deixar
passar um «deixa o like», porque o conhecimento não volta.

**Vícios de linguagem**, em quatro níveis:

| Nível | O que apaga |
|---|---|
| Nenhuma | só junta as repetições da legenda |
| Segura | «né», «tipo assim», «tá ligado», hesitações, palavra dobrada |
| Padrão | mais «cara», «sabe», «beleza» — só quando isolados por vírgula |
| Agressiva | essas muletas em qualquer posição |

O nível agressivo tem guardas: `cara` e `gente` não se apagam com artigo ou preposição à
frente (`a gente vai pescar` é «nós», `a cara do peixe` é a cara do peixe), e `sabe`,
`entendeu` e `viu` não se apagam com sujeito à frente (`você sabe amarrar o nó`, `ele viu o
cardume`). Sem essas guardas, o primeiro teste escreveu «hoje a vai pescar tilápia».

Um pormenor que dá trabalho em português: o `\b` do JavaScript conta só `[A-Za-z0-9_]` como
palavra, por isso `\bné\b` nunca casa — entre o `é` e o espaço não há fronteira aos olhos
dele. As fronteiras estão escritas à mão, com a classe acentuada.

### Estruturação e vocabulário controlado

A saída leva cabeçalho YAML e secções `# Tipo de Peixe`, `# Local`, `# Técnica`, `# Isca`,
`# Equipamento`, `# Segurança`, com a contagem de vezes que cada termo aparece — o peixe
citado trinta vezes é o assunto, o citado uma vez é passagem.

As etiquetas saem de um vocabulário fechado de 86 termos canónicos: `tilapia`, `Tilápias` e
`TILÁPIA` viram sempre **Tilápia**. Etiqueta livre escrita de três maneiras parte a
importação, por isso a lista é fechada e está visível no separador. Não há modelo nenhum
nisto — é dicionário e correspondência de palavra inteira, o que faz correr offline e
devolver sempre o mesmo resultado para a mesma entrada.

Com a auditoria ligada, o ficheiro termina com a contagem do que foi retirado e a lista das
frases removidas e aparadas. Sem isso a limpeza é invisível, e limpeza invisível não se
confere antes de importar.

## Como funciona

O extrator de PDF é escrito do zero em JavaScript, sem nenhuma biblioteca externa.
Ele descomprime os fluxos com a `DecompressionStream` nativa, varre os objetos do
documento, expande object streams, percorre a árvore de páginas e interpreta os
operadores de texto do content stream, montando as linhas por coordenada.

Problemas de PDFs reais que ele resolve, todos encontrados em documentos de verdade:

- **Fontes CID sem tabela `ToUnicode`.** Os códigos guardados são índices de glifo, não
  letras. O leitor prioriza ToUnicode, CMap Unicode predefinido confirmado ou relação
  CID→GID/cmap da própria fonte quando inequívoca. Não empresta mapeamentos de outra
  fonte por semelhança de nome/família; quando não há correspondência confiável, marca
  o código por � com aviso.
- **Sobreimpressão.** Alguns PDFs desenham o mesmo texto dezenas de vezes na mesma
  coordenada. Fragmentos repetidos na mesma posição são descartados.
- **Escala na matriz de texto.** As posições estão no espaço do dispositivo e o avanço do
  texto no espaço do texto. Somá-los só funciona com escala 1; em PDFs de Illustrator e
  InDesign, que usam letra de tamanho ~1,6 com escala ~27, o texto saía estilhaçado
  (`equipamen  t o`). O avanço é convertido antes de ser somado.
- **Texto justificado.** O espaçamento esticado põe cada palavra numa posição própria, e
  parágrafos inteiros eram lidos como tabelas. Distinguem-se pela decisão das colunas
  (numa tabela cada coluna está quase sempre cheia ou quase sempre vazia) e pelo conteúdo
  numérico.
- **Pontilhado de índices.** `Título ....... 12` vem em fragmentos sobrepostos, com o
  triplo dos pontos necessários. Gastava tokens e fazia o índice parecer tabela.
- **Versalete.** A inicial maior parte a palavra (`L EI DE D ALTON`). A mudança de tamanho
  de letra é a assinatura, e a junção está presa a ela — senão `DO AR` viraria `DOAR`.
- **PDFs cifrados compatíveis.** O leitor verifica a abertura autorizada por usuário
  sem palavra-passe e a permissão geral de extração antes de interpretar páginas.
  RC4 e AES-128 são suportados nas revisões implementadas; permissão proibida ou
  incerta, senha necessária e formatos não suportados são recusados, sem OCR como atalho.

Num catálogo de 52 páginas, a saída ficou em 96% do volume do `pdftotext` do Poppler,
com 0,2% de caracteres sem tradução.

## Limitações

- **PDFs escaneados exigem o OCR, que é opcional e imperfeito.** Se as páginas forem
  fotografias, não existe texto para extrair. A opção **Ler páginas escaneadas** resolve a
  maioria dos casos, ao custo de uma descarga inicial de ~5 MB, de alguns segundos por
  página e de erros de reconhecimento — veja [Páginas escaneadas](#páginas-escaneadas-ocr).
  Com a opção desligada, o app avisa quando deteta esse caso, e no `.zip` o ficheiro leva
  uma nota a explicar em vez de sair com zero bytes.
- **JPEG 2000 não abre.** É raro, e só o Safari o descodifica nativamente. O app diz que
  não conseguiu em vez de devolver texto errado.
- **Fórmulas matemáticas saem estropiadas.** Os parênteses grandes são montados com
  pecinhas cujos códigos calham em letras acentuadas, e aparecem no texto como `ç` ou `÷`.
  Pior: uma equação é bidimensional, com numerador sobre denominador, e texto corrido é
  uma linha só — a informação perde-se na conversão. Nenhuma ferramenta de extração
  resolve isto bem; o `pdftotext` sofre do mesmo.
- **PDFs com palavra-passe exigida, AES-256 ou extração proibida/incerta** são recusados.
  Solicite ao responsável pelo documento uma cópia autorizada e compatível com
  extração; o conversor não tenta senha de proprietário nem contorna restrições.
- **Aparência, recortes e ocultação.** O conversor não é renderizador PDF integral
  nem verificador de anonimização. Há verificações delimitadas da árvore atual,
  Redact explícita, camadas opcionais, CropBox, Tr7 e BBox de formulário, com avisos
  de omissão quando aplicáveis; não detectam todos os recortes, tarjas e
  sobreposições, nem autenticam fontes. Para conteúdo sigiloso/ocultado, use uma
  cópia autorizada com apenas a aparência visível incorporada e conferida.
- **A legenda tem de entrar por uma das três portas**: o atalho «Pegar do YouTube», um
  ficheiro largado na página, ou colada à mão. A página, sozinha, não consegue buscar nada.
  Expandir um endereço de playlist em vídeos continua a exigir o repetidor.
- **Com repetidor, o YouTube recusa parte dos pedidos** por virem de datacenter. Não há
  promessa de funcionamento; a conversão local continua disponível com legenda
  obtida pelo usuário. Não é necessário configurar repetidor para converter
  PDFs ou transcrições importadas.
- **A legenda automática erra nomes.** Num vídeo real sobre robalo, o YouTube escreveu
  «roubalo», «roubal» e «romalo». O conversor limpa ruído e repetição; não conserta o que
  o YouTube ouviu mal, e nenhuma ferramenta conserta sem reprocessar o áudio.
- **A pontuação é heurística.** Os parágrafos são cortados pelas pausas do vídeo, não por
  compreensão da frase. Sai legível, mas não é a pontuação que um humano poria.
- **O vocabulário é fechado.** Um peixe fora da lista dos 86 termos não é etiquetado. É o
  preço de nunca inventar uma etiqueta que o app do outro lado não conhece.
- Alguns glifos podem faltar quando nenhuma fonte do documento oferece a correspondência.
- Lotes muito grandes podem pesar no celular. O app avisa e permite cancelar no meio.

## Saber que versão está a correr

O rodapé mostra a versão. Quando o servidor tem uma mais recente, aparece ao lado
**«há uma versão nova: guarde resultados e rascunhos antes de fechar e reabrir»**.

A cópia instalada fica guardada no aparelho, e o navegador só a troca quando a aplicação é
**fechada e reaberta** — no telemóvel, pelo multitarefas; ir ao ecrã principal não chega.
Ao publicar uma alteração, incrementar `VERSAO` no `sw.js` e o número em `#versaoApp` no
`index.html`.

## Instalar como aplicativo

Servida por HTTPS, a página instala-se como um aplicativo de verdade — ícone próprio,
janela sem barra de endereço, e abre **sem internet**.

- **Android e computador (Chrome, Edge):** no menu do navegador, escolha *Instalar*.
- **iPhone e iPad:** toque em **Partilhar** na barra do Safari e escolha
  *Adicionar ao Ecrã Principal*.

A página mostra o caminho certo sozinha, conforme o aparelho, e esconde-o quando já está
instalada. Houve aqui um botão «Instalar aplicativo», retirado por depender do aviso
`beforeinstallprompt`: aparecia e desaparecia sozinho, e quando aparecia sem o aviso não
fazia nada. O menu do navegador faz o mesmo e está sempre no mesmo sítio.

Depois de instalado e com seus recursos em cache, o app pode abrir em modo avião.
Os recursos do aplicativo ficam no aparelho; documentos da fila e resultados não
são salvos automaticamente.

## Estrutura

O aplicativo continua a ser **um arquivo só**: `index.html` traz o HTML, o CSS, o
JavaScript, o extrator de PDF, o gerador e o leitor de ZIP. Sem dependências, sem CDN.
Basta salvar esse arquivo e abrir — funciona sozinho.

Os restantes arquivos existem apenas para a versão publicada por HTTPS e são opcionais:

| Arquivo | Para que serve |
|---|---|
| `manifest.webmanifest` | Nome, cores e ícones para a instalação |
| `sw.js` | Faz o app abrir sem rede depois de instalado |
| `ocr/` | O leitor de páginas escaneadas, baixado só quando o OCR é usado ([detalhes](ocr/README.md)) |
| `icone-*.png` | Ícone no ecrã principal e na lista de aplicativos |
| `robots.txt`, `sitemap.xml` | Permitem que buscadores encontrem a página |

O `sw.js` busca o HTML **pela rede primeiro** e só recorre à cache se não houver ligação.
É deliberado: um service worker que serve a cache primeiro faz a versão antiga continuar
a aparecer depois de publicada uma correção, e o sintoma é indistinguível de um erro no
código. Ao alterar o app, incremente `VERSAO` no topo do `sw.js`.

## Publicar sua própria cópia

Ative o GitHub Pages nas configurações do repositório (Settings → Pages → Branch: `master`,
pasta `/root`). Em poucos minutos a página fica no ar e você compartilha o link.

Servida por HTTPS, ela ganha três coisas que o `file://` não permite: o botão de copiar
usa a área de transferência moderna, o botão **Compartilhar** abre a folha de partilha do
celular (ou copia o link no computador), e dá para adicionar à tela de início.

## Aplicativo irmão: Laudo

[**Laudo**](https://github.com/jiomavj-tech/laudo) parte da mesma ideia — um arquivo HTML,
sem servidor, sem upload — para outro problema: relatórios de avaliação técnica de elétrica,
câmeras, portões e cerca elétrica, montados no celular a partir de foto e voz.

Esteve na pasta `laudo/` deste repositório e mudou-se para o seu próprio, em
<https://jiomavj-tech.github.io/laudo/>. Dois aplicativos no mesmo sítio partilhavam sitemap,
histórico e publicação, e cada alteração num obrigava a pensar no outro.

## Licença

**Todos os direitos reservados** — veja [LICENSE](LICENSE).

O aplicativo é livre para usar. O código não é livre para copiar: redistribuir, hospedar
uma cópia própria, modificar ou explorar comercialmente exige autorização por escrito.
Pedidos pelo [perfil do autor](https://github.com/jiomavj-tech).

Enquanto o repositório for público, os Termos do GitHub permitem que outros utilizadores
o vejam e bifurquem dentro da plataforma — isso a licença não afasta. Fora do GitHub, as
restrições acima aplicam-se integralmente.

### Segurança da cache (v20)

A atualização remove apenas caches antigas do PDF → IA, preservando caches de outros aplicativos na mesma origem. O modo offline serve somente a página principal e os recursos do app; não guarda respostas de serviços irmãos ou pedidos arbitrários. A instalação só conclui após obter a página principal.

### Intervalos e arquivos homónimos (v21)

Intervalos inválidos são recusados antes de converter; quando nenhuma página pedida existe, o cartão explica o erro. Intervalos parcialmente disponíveis são sinalizados. Arquivos com o mesmo nome e tamanho não são excluídos automaticamente, pois podem ser documentos diferentes; o caminho na pasta/ZIP ajuda a identificar. Nomes repetidos no ZIP de saída recebem sufixos.

### Integridade dos ZIPs e OCR entre atualizações (v22)

A extração confere tamanho declarado, CRC, catálogo e cabeçalhos; arquivos truncados/corrompidos são sinalizados por item. Por segurança de memória, ZIPs e total extraído por ZIP têm teto de 512 MB, e cada PDF dentro do ZIP de 256 MB; use lotes menores ou PDFs soltos se necessário. Os recursos OCR conhecidos permanecem em cache própria ao atualizar a interface, sem baixar outra vez. O motor/modelo têm versão própria no service worker e devem mudar quando os arquivos OCR mudarem.

### Preferências e conversões consistentes (v23)

PDF guarda no aparelho formato, limpeza, marcas e blocos; intervalos, OCR, nomes e conteúdo não são persistidos. O botão Restaurar opções PDF volta aos padrões. A aba YouTube tem divisão em blocos própria. Cada conversão congela formato, opções e texto de entrada do lote; as mudanças valem apenas na próxima conversão e não mudam a extensão, limpeza ou divisão dos arquivos já prontos.

### Páginas mistas (v24)

Quando uma página contém pouco texto embutido e imagens escaneadas, o OCR acrescenta o que reconhece sem substituir o texto embutido. A ordem mista é aproximada e o cartão sinaliza a necessidade de conferir.

### Transcrições de estudo e Fish Tank (v25)

Escolha Geral (padrão conservador para palestras, aulas, homilias etc.) ou Pesca — Fish Tank (mesmas etiquetas e limpeza anterior). Geral mantém frases, palavras, pontuação e repetições não claramente sobrepostas, sem etiquetas de pesca; só elimina sobreposição de pelo menos duas palavras quando os tempos efetivamente se cruzam. A escolha fica no aparelho. SRT/VTT, SBV, JSON3 e XML/TTML são processados localmente; valores em milissegundos são convertidos corretamente.

### Cancelamento e resultados preservados (v26)

Cancelar durante PDF interrompe entre páginas e conserva resultado parcial, identificado no nome; ao abrir ZIP interrompe entre entradas e deixa os PDFs extraídos na fila. Durante um lote, nova importação espera a finalização; mensagens de ZIP não apagam resultados anteriores. PDFs sem texto geram uma explicação em vez de arquivo vazio, sem sugerir upload. Controle de retirar arquivo tem alvo de toque ampliado e progresso acessível.

### Nomes e importação de lote (v27)

A exportação usa nomes compatíveis com sistemas de arquivos e sanitiza metadados YAML/Markdown. Legendas válidas de um lote JSON são preservadas mesmo que outras entradas estejam vazias ou inválidas. Um ID inválido não produz endereço ou caminho de arquivo: a legenda continua disponível sem link, com aviso. Arquivos de legenda acima de 64 MB devem ser divididos.

### Layout de texto (v28)

Para prosa em duas colunas marque a opção explícita. Apenas regiões com goteira clara, texto dos dois lados em três ou mais linhas alinhadas são reordenadas; áreas ambíguas, títulos, rodapés e tabelas ficam na ordem de origem. Confira a leitura, pois não é uma reconstrução visual perfeita. No Markdown, tabelas simples de duas células alinhadas com valores numéricos suficientes recebem estrutura de tabela.

### Falhas de leitura e documentos protegidos (v29)

PDFs que exigem senha não são abertos nem testados por tentativa de senhas; AES-256 não suportado. Documentos sem páginas legíveis são rejeitados, e páginas com fluxos corrompidos são sinalizadas no cartão e no arquivo exportado, preservando o que pôde ser extraído. Por segurança de memória, PDFs diretos acima de 512 MB e fluxos comprimidos expandidos acima de 128 MB são recusados; divida arquivos grandes em partes.

### Acessibilidade e prévias extensas (v30)

A auditoria axe identificou contraste deficiente e semântica de lista nos passos do YouTube, corrigidos. As abas aceitam setas, Home e End; prévias roláveis são focáveis e o texto inteiro pode ser recolhido sem perder resultado ou foco. Botões de remoção de legenda têm alvo de 44 px, nomes acessíveis, e rótulos de progresso. Testado com PDF sintético de 120 páginas, sem rede e sem conteúdo real.

- V31: divisão em blocos conserva integralmente os caracteres do texto (incluindo Unicode e espaços); seleção de transcrições sem remoção da fila; cópia manual expande a prévia inteira se a área de transferência estiver bloqueada. Limites de tokens permanecem aproximados.

- V32: importação de legendas valida UTF-8 (com ou sem BOM) e UTF-16 LE/BE com BOM; codificação incerta, JSON inválido e arquivos vazios são sinalizados sem conversão silenciosa. Importação limita o lote local a 500 itens/32 milhões de caracteres; exporte e inicie outro lote se necessário.

- V33: importação e conversão local de transcrições bloqueiam alterações concorrentes na fila e permitem cancelar entre arquivos/entradas. A fila permanece intacta; conversão interrompida ou com falhas identifica ZIP e arquivo conjunto como parciais.

- V34: notas de extração separadas do texto em TXT/MD informam páginas selecionadas, ausentes ou sem texto, OCR/misto e interrupções/falhas. Barras de download só aparecem quando disponíveis. Conversão nativa completa não recebe nota desnecessária; resultado parcial é identificado também no arquivo e no ZIP/junção.

- V35: extrator respeita os codespaces ToUnicode de 1 a 4 bytes, mapeamento exato de acentos, ligaturas e emoji, e CID→GID da própria fonte. Sem mapa confiável, marca � e informa limitação em vez de inferir símbolos de fontes diferentes; recuperação pela fonte própria é registrada na nota de extração. Não promete reconstruir fontes não mapeadas nem codecs externos.

- V36: texto de Form XObjects invocados é extraído com matrizes e escopos locais, incluindo aninhamento e reuso em posições distintas. Ciclos, matriz/fonte/recursos ilegíveis e limites (12 níveis, 2048 invocações, 32 MB de fluxos de formulário por página) recebem aviso no resultado parcial. Não renderiza clipping/geometria complexa integralmente nem executa ações, links, JavaScript ou PostScript do PDF.

- V37: OCR compõe somente imagens XObject efetivamente invocadas, na ordem de pintura, incluindo reuso, Form/BBox e recortes retangulares/CropBox. Imagens não pintadas, fora da área visível ou com opacidade zero não são reconhecidas; composição incerta por máscara, camada, transparência, recorte complexo, pintura posterior, anotação/tarja, fluxo ilegível ou limites interrompe OCR com aviso. Não é renderizador PDF integral nem verificador de anonimização/tarjas: confira visualmente o original e não use o conversor para recuperar conteúdo ocultado.

- V38: OCR misto opt-in para páginas com texto nativo e imagem pintada de pelo menos 25% da área visível e 40 mil pixels. OCR padrão permanece inalterado; opção não persistida. Texto nativo permanece, OCR acrescenta linhas não equivalentes após normalizar espaços e caixa e export avisa possíveis duplicações, ordem e uso de imagem grande que pode ser ilustração. Respeita integralmente os bloqueios de visibilidade da V37; imagem pequena, recortada abaixo do limiar ou composição incerta não é reconhecida no modo misto.

- V39: hífens de quebra são conservadores por padrão. Une linhas apenas com continuidade de fonte, tamanho e posição; mantém hífen visível em ar-condicionado/vídeo-porteiro, retira hífen suave claramente discricionário, não reúne códigos/números/colunas/fontes/páginas ambíguos. Modo heurístico de retirada de hífen visível é opcional e recebe nota; não é correção ortográfica. Modo original mantém hífens e quebras detectadas; botão Texto extraído sem limpeza desativa edição de parágrafos, espaços, bordas, OCR e divisão, preservando o texto extraído, não a aparência gráfica do PDF.

- V40: mapeamentos de fontes simples seguem [PDF 32000-1:2008, §9.6.6 e Anexo D.2](https://opensource.adobe.com/dc-acrobat-sdk-docs/pdfstandards/PDF32000_2008.pdf#page=271) e a [tabela de nomes Adobe Glyph List 2.0](https://github.com/adobe-type-tools/agl-aglfn/blob/4036a9ca80a62f64f9de4f7321a9a045ad0ecfd6/glyphlist.txt), [licença BSD-3](licenses/adobe-glyph-list.txt). MacRoman do PDF (não o codec de plataforma), WinAnsi e Standard Latin não incorporada são tratados separadamente; nome literal StandardEncoding também aceito por compatibilidade. ToUnicode válido prevalece; Differences explícitas preservam nomes conhecidos, inclusive componentes/sufixos conforme AGL. Códigos não mapeados, fontes simbólicas/embutidas sem mapa confiável, MacExpert e encodings desconhecidos recebem � e aviso, não valores Unicode presumidos. A tabela é reproduzível com tests/generate-pdf-encodings.py; nenhuma dependência/rede nova em execução.

- V41: fontes Type0 com CMap Unicode predefinido exigem nome exato da [tabela 118, PDF 32000-1 §9.7.5.2](https://opensource.adobe.com/dc-acrobat-sdk-docs/pdfstandards/PDF32000_2008.pdf#page=281) e CIDSystemInfo de coleção Adobe compatível. UCS-2 e UTF-16BE distinguem pares surrogate válidos; pares inválidos, nomes/coleções desconhecidos e códigos CID sem mapeamento confiável recebem � com aviso. ToUnicode continua prioritário; não se pressupõe equivalência CID→Unicode. Sem ToUnicode, os códigos Unicode de origem são recuperados diretamente, sem validar cobertura de glifos/CIDs, versões de suplemento, avanços tipográficos (usa largura padrão) ou ordem vertical; a nota separada informa essa limitação. Não há carregamento/execução de CMaps externos.

- V42: Markdown diferencia estrutura gerada (títulos, listas, tabelas, marca de página e links canônicos da fonte YouTube reconhecida) de conteúdo literal extraído (texto, HTML, Markdown, URLs, referências e campos de transcrição). Endereços literais recebem code spans e outros marcadores são escapados; YAML conserva valores ao decodificar, sem injetar HTML ou links mesmo em renderizador que ignora o cabeçalho. URLs de fonte não reconhecidas ou incompatíveis com o ID ficam literais; apenas links canônicos YouTube recebem marca temporal clicável. Blocos Markdown não cortam linhas com escapes/code spans e podem exceder o alvo aproximado; TXT sem limpeza permanece intacto. Testes com markdown-it (HTML e linkify ligados) em conteúdo sintético; não há requisição a endereços do documento nem dependência nova no navegador. O app não sanitiza renderizadores/plug-ins externos e não garante o comportamento de programas que reinterpretem o Markdown de outra forma.

- V43: [PDF 32000-1 §12.5.6.23](https://opensource.adobe.com/dc-acrobat-sdk-docs/pdfstandards/PDF32000_2008.pdf#page=421) distingue anotação de ocultação `/Redact` da remoção efetiva. Página com essa anotação explícita em `/Annots` é omitida integralmente antes de processar texto ou imagens, inclusive modo OCR misto e TXT sem limpeza; outras páginas continuam e exportação recebe sufixo parcial, identificação das páginas omitidas e aviso. Não há opção para recuperar a área. Camada invisível de OCR normal sem essa anotação não é descartada genericamente. Não é verificador de anonimização: tarjas gráficas, máscaras, camadas, anotações malformadas e outros métodos de ocultação podem não ser detectados. Utilize uma cópia com remoção efetiva já aplicada e conferida.

- V44: índice de objetos e árvore de páginas conforme [PDF 32000-1 §7.5.4–7.5.8](https://opensource.adobe.com/dc-acrobat-sdk-docs/pdfstandards/PDF32000_2008.pdf#page=48). Somente o `startxref` vinculado ao EOF final, trailer /Root atual, entradas ativas de tabelas/streams xref, objetos comprimidos autorizados pelo índice e gerações válidas são usados. Em revisões incrementais, a entrada mais recente prevalece; /Prev serve apenas para resolver objetos ainda ativos, não recuperar revisões anteriores. Objetos livres, não indexados, páginas órfãs e catálogo anterior nunca são pesquisados como fallback. Xref híbrido usa tabela e fluxo suplementar antes de /Prev; estrutura linearizada exige vínculo final e parâmetros básicos confirmados. Raiz/árvore, cadeia, xref ou posições incompatíveis são recusados; stream atual ilegível fica parcial sem procurar `endstream` em outros objetos. Limites de 1 milhão de objetos, 64 seções e 2 milhões de entradas acumuladas. Utilize cópia autorizada exportada novamente se o índice não puder ser confirmado. Não é reparador de PDF, verificador de assinatura, anonimização ou conformidade integral.

- V45: respeita as permissões de acesso do Standard Security Handler, [PDF 32000-1 §7.6.3.2 Tabela 22](https://opensource.adobe.com/dc-acrobat-sdk-docs/pdfstandards/PDF32000_2008.pdf#page=69). Antes de processar conteúdo de PDF protegido, confirma revisão suportada e campo /P de 32 bits (representação assinada ou sem sinal equivalente), exige bit 5 explícito de extração geral e autenticação de usuário já suportada com senha vazia. Bit 10 de acessibilidade, impressão ou OCR não substituem a permissão de cópia. Se proibição ou permissão incerta, arquivo recusado integralmente: sem texto, imagens ou OCR, antes da leitura de conteúdo. Solicite ao responsável uma cópia autorizada para extração; não tenta senhas de proprietário, não supera proteção e não amplia suporte de cifragem. Testes exclusivamente sintéticos RC4 R2/R3 e AES R4, flags permitidas/proibidas/inválidas e imagem; fixtures e gerador opcional em tests/permissoes.json e tests/generate-permissoes.py.

- V46: preparação inicial mostra a etapa corrente antes da primeira página (arquivo, referência cruzada, indexação/validação de objetos, proteção, objetos comprimidos, árvore de páginas e mapas de fontes). Pausas cooperativas em blocos moderados permitem Cancelar enquanto se prepara o PDF, inclusive a reindexação para OCR. Cancelamento inicial não produz arquivo nem converte páginas de uma árvore ainda incompleta; a fila e resultados de arquivos anteriores permanecem. Se interrompido somente no preparo do OCR, texto nativo já validado permanece com indicação de resultado parcial. Limite de 512 MB também na API; limites xref/descompressão mantidos. Operações síncronas individuais, decodificação e ordenação podem levar tempo até a próxima pausa; não há promessa de cancelamento instantâneo. Teste com fixtures de menos de 3 MB e 8 mil objetos, 3 mil comprimidos e 700 páginas (seleção de duas), sem usar documentos reais.

- V47: cada resultado de PDF ou transcrição oferece **Buscar no texto completo**, inclusive além da prévia limitada, sem abrir todo o arquivo. Busca literal, sem regex, não diferencia maiúsculas/minúsculas, com opção de ignorar acentos latinos; formas Unicode canonicamente equivalentes e emoji preservam trechos do texto original. Contagem/navegação Anterior/Próxima e realce literal usam apenas nós de texto, sem interpretar HTML ou alterar copiar/baixar. Consulta de até 200 caracteres, até 5 mil ocorrências (ou mais, indicando refinar), leitura em blocos de 32 mil unidades Unicode aproximadas, cancelável e sem índice gigante ou persistência; sequências combinantes muito longas podem limitar a correspondência. Consultas e trechos ficam temporários no cartão, desaparecem ao limpar/recarregar. Testes offline 320/390 px, teclado, axe com busca aberta, texto sintético extenso e casos Unicode.

- V48: a busca nos resultados de PDF informa a página de origem da ocorrência mesmo sem marcas de página no export. Mapeamento efêmero criado durante a montagem do texto, com intervalos ajustados pelas mesmas substituições de espaços/quebras; não infere página por texto ou número. Marca gerada, nota de extração, separador ou ocorrência que cruza intervalos não recebe página. Identifica página que contém OCR e leitura parcial quando aplicável, sem atribuir OCR a uma palavra específica. **Copiar trecho** copia contexto literal do resultado (limitado à página quando conhecida), sem as reticências de visualização; se clipboard bloqueado, campo somente leitura permite seleção manual. Trecho excepcionalmente longo abreviado não é copiado silenciosamente. Nenhum mapa, consulta ou documento persistido. 60 hashes SHA-256 do export V47 (TXT/MD, marcas, espaços, hífens, colunas, OCR/parcial) iguais; testes móveis e OCR real sintético verificam origem e cópia.

- V49: na busca das transcrições, o intervalo do parágrafo é indicado quando todos os blocos de legenda que contribuíram texto apresentam início e fim confirmáveis e ordem temporal compatível (SRT, VTT, SBV, TTML simples e JSON3). Não é o tempo exato de uma palavra; representa o intervalo das falas que formaram o parágrafo, inclusive antes da limpeza. Bloco repetido sem novas palavras não amplia artificialmente a origem. Texto sem tempos, início sem fim, tempos inválidos/fora de ordem, TTML de contexto relativo/incerto, título, marca gerada, nota e ocorrência cruzada não recebem intervalo inferido. A busca funciona com as marcas de tempo ligadas ou desligadas; cópia segue o trecho literal do parágrafo, nenhuma abertura de link nova. Mapa temporário, sem persistência. 176 hashes de export da V48 idênticos TXT/MD em 11 cenários de legendas e perfis, com/sem marcas, auditoria e metadados.

- V50: **Buscar em todo o lote** aparece quando há pelo menos dois resultados convertidos, tanto no fluxo PDF/ZIP quanto nas transcrições. Busca literal percorre cada resultado sem concatená-los ou cruzar arquivos, com o mesmo limite global de 5 mil ocorrências, cancelamento e acentos da busca individual. Mostra número/nome do resultado (posição distingue homônimos), quantidade de arquivos com ocorrência, página ou intervalo temporal somente quando comprovados e copia contexto do arquivo correto. Arquivos não convertidos não são pesquisados; lote parcial é sinalizado. Ao limpar/reconverter, o mapa e a busca do lote desaparecem. Nenhum índice, consulta, texto, transmissão ou custo adicional; TXT, Markdown e ZIP não são alterados. Testes sintéticos em 320/390 px, homônimos, fontes com/sem cronologia, ZIP antes/depois, cancelamento e privacidade.

- V51: nos lotes já convertidos, **Selecionar para exportar** permite marcar/desmarcar resultados por posição e nome (inclusive homônimos), sem apagar ou reconverter. Todos marcados é o padrão a cada nova conversão; nenhum selecionado desabilita ZIP/conjunto. Exportação usa a seleção capturada ao clicar, com contagem e nota separada da parcialidade de conversão original, sem nomes nem conteúdo omitidos. O ZIP de seleção contém LEIA-ME-selecao.txt; arquivos selecionados mantêm o texto e as regras de blocos, e o conjunto recebe a nota de seleção. Exportar todos conserva o formato/nome/bytes anteriores. A busca continua em todos os resultados convertidos, não só os marcados. Nada fica persistido; o cartão e download individual permanecem disponíveis.

- V52: leitura ZIP valida tamanho/contagem/limites do catálogo central e ZIP64, nomes e flags/método/CRC/tamanhos do cabeçalho local, limites por membro e descritores com/sem assinatura (bit 3 e largura ZIP64) antes da descompressão. Referência: [PKWARE APPNOTE](https://pkware.cachefly.net/webdocs/casestudies/APPNOTE.TXT), seções 4.3.2, 4.3.7, 4.3.9, 4.3.12–16 e 4.5.3. Catálogo ambíguo ou truncado é recusado; um membro inválido não entra na fila, demais membros inequívocos e íntegros são mantidos. Assinatura digital opcional tem apenas estrutura verificada, não autenticidade. ZIP cifrado, dividido ou não confirmável continua não suportado; não recupera bytes por tentativa. Limites anteriores mantidos; saída ZIP32 valida 65.534 itens antes de nomes e evita busca quadrática por sufixos repetidos, sem alterar sequência de nomes. Testes 32/64, descriptors, Python zipfile streaming/seekable deflate, divergência local/central, CRC/tamanho/overlap, ZIP32 com hash fixo idêntico V51, 4 mil homônimos e navegador offline.

- V53: nomes ZIP sem flag EFS declaram CP437 padrão, com tabela determinística [Unicode CP437](https://www.unicode.org/Public/MAPPINGS/VENDORS/MICSFT/PC/CP437.TXT) e sem depender de TextDecoder não suportado. Nomes com EFS requerem UTF-8 válido, sem substituir byte inválido por caractere inventado. Extra Unicode Path 0x7075 v1 pode indicar nome UTF-8 quando CRC dos bytes originais confere; versão desconhecida/CRC antigo são ignorados conforme [APPNOTE Apêndice D e §4.6.9](https://pkware.cachefly.net/webdocs/casestudies/APPNOTE.TXT). Conflitos de nomes/estrutura, UTF-8 inválido, controles e codificação estendida não identificável são recusados com aviso, sem recuperar membro por tentativa. Caminho relativo de ZIP/pasta selecionada aparece apenas no rótulo local de origem da busca e seleção, não no conteúdo, nome de export ou armazenamento. Fixtures de 128 valores altos CP437, nomes Unicode, 0x7075 positivo/negativo, browser offline com dois PDFs sintéticos homônimos e caminhos diferentes e ZIP de saída sem caminhos.

- V54: importação de ZIP incompleta (membro PDF identificado recusado, não processado por cancelamento, limite, nome/tipo indeterminado, catálogo não confirmado ou fonte escolhida não inspecionada) tem resumo efêmero com **contagens observadas**, sem inventar quantidade de PDFs/nomes desconhecidos. Aviso permanece após conversão e o resultado captura o estado da fila no início; novas importações não alteram exportações anteriores até converter novamente. Em ZIP ou conjunto do lote com importação incompleta, mesmo com um único resultado, uma nota separada indica o que faltou sem listar nomes/caminhos omitidos. Conversão parcial e seleção são indicadas separadamente. Exportação individual mantém bytes; ZIP normal sem pendências mantém formato anterior. Limpar fila/recarregar reinicia contagens, nenhum arquivo privado ou resumo persistido. Testes de membro recusado, catálogo incerto, limite, cancelamento, snapshot e combinação com conversão parcial e seleção.

- V55: páginas com **uso explícito de camada opcional** (/OC em sequência de conteúdo, OCG/OCMD de propriedade, Form/Image XObject invocado ou anotação) são omitidas integralmente antes do texto/OCR, sem tentar determinar estado ON/OFF; o contexto de visualização do usuário não está disponível. Em documento/contexto de camadas cuja inspeção é inconclusiva (por exemplo, fluxo ausente ou imagem inline), também não se afirma visibilidade. Referência [PDF 32000-1 §8.11.3](https://opensource.adobe.com/dc-acrobat-sdk-docs/standards/pdfstandards/pdf/PDF32000_2008.pdf#page=236). Scanner estrutural limitado, não recupera camada oculta, não executa ações; defesa adicional dos intérpretes para marcadores explícitos em formulários de PDF malformado sem catálogo. Páginas sem uso de camada, inclusive com recursos OCG só declarados, continuam convertidas; camada de OCR invisível não-OCG continua legítima. Nota de páginas omitidas distinta de /Redact, sem prometer detecção universal de tarjas/anonimização ou todo tipo de visibilidade. Solicite cópia autorizada com somente conteúdo visível incorporado (camadas removidas e conferidas). Fixtures ON/OFF, marcadores escapados, OCMD, Form/Image/annot/nested, imagem inline incerta, página normal e OCR invisível; teste navegador para zero OCR de página omitida, busca e export sem marcador sintético.

- V56: texto nativo respeita rotação de página /Rotate herdada ou definida na página (90/180/270 e ângulos equivalentes; [PDF 32000-1 Tabela 30 e §7.7.3.4](https://opensource.adobe.com/dc-acrobat-sdk-docs/standards/pdfstandards/pdf/PDF32000_2008.pdf#page=86)). Matriz da área MediaBox/CropBox confirmada transforma posições e formulários para permitir ordenar linhas no referencial visual quando a direção dos trechos após rotação é horizontal confirmada. Se caixa/Rotate inválido, texto vertical/invertido/misto ou modo de escrita Type0 incerto, não inventa ordem visual: mantém trechos na sequência do fluxo, sem inferir colunas, bordas, títulos, junção de linhas ou hífens nessas páginas, e indica limitação na nota. /Rotate 0 e OCR não foram alterados. Fixtures sintéticas provaram inversão/troca de linhas 90/180/270 na V55; mesma ordem e coordenadas confirmadas na V56, herança/override, CropBox e Form, negativo/450 e modo vertical ambíguo. Browser offline e export TXT/MD, cumulativos.

- V57: avanço horizontal confirmado do texto usa a projeção real do eixo de Tm × CTM e escalonamento Tz, não a raiz do determinante como medida de largura. A referência horizontal dos limiares de espaçamento e o ajuste TJ acompanham esse eixo; altura de linha acompanha a escala vertical quando horizontalmente confirmada. Referência [PDF 32000-1 §9.3.4 e §9.4.4](https://opensource.adobe.com/dc-acrobat-sdk-docs/standards/pdfstandards/pdf/PDF32000_2008.pdf#page=260). Não altera letras, inventa ortografia ou substitui larguras de fonte desconhecidas; espaços continuam heurística de posição. Transformação usual, escrita vertical/indeterminada, Type3 e OCR mantêm caminho anterior; fallback de orientação V56 mantido. 11 fixtures com larguras declaradas e coordenadas esperadas (CTM/Tm anisotrópicos, Tz, TJ, Tc, escala mista e Rotate); 9 corrigem falsas junções/espaços na V56, 2 controles literal/normal inalterados. Browser offline TXT/Markdown/ZIP 320/390 e regressões.

- V58: texto de página com **CropBox explicitamente menor que MediaBox** (herdado ou local) só é exportado se a extensão declarada dos glifos estiver confirmada dentro da área recortada. Usa FontDescriptor.FontBBox (envoltória de glifos) e larguras simples declaradas ou Identity-H de escrita horizontal com W/DW confirmáveis, matriz Tm×CTM, Tz, Tc/Tw e rise, **antes** de mapear bytes para Unicode. Referências [PDF 32000-1 Tabela 30](https://opensource.adobe.com/dc-acrobat-sdk-docs/standards/pdfstandards/pdf/PDF32000_2008.pdf#page=85), [§9.2.4](https://opensource.adobe.com/dc-acrobat-sdk-docs/standards/pdfstandards/pdf/PDF32000_2008.pdf#page=249) e [Tabela 122 FontBBox](https://opensource.adobe.com/dc-acrobat-sdk-docs/standards/pdfstandards/pdf/PDF32000_2008.pdf#page=290). Página cuja extensão cruze/ultrapasse o recorte ou não possa ser verificada (caixa inválida, fonte sem métricas declaradas, modo gráfico/operador/fluxo inválido ou incerto) é omitida inteira com aviso separado; OCR integrado não tenta recuperá-la. Isso é deliberadamente conservador: PDFs legítimos muito próximos de bordas ou recortados com fontes sem descriptor/Widths, modos verticais ou codificações CID não confirmáveis podem exigir cópia autorizada com recorte efetivamente aplicado. Página com recorte ausente/igual/maior (interseção igual à MediaBox) mantém via anterior. Tr3 invisível de OCR dentro do recorte, com métricas confirmadas, e imagem comum continuam disponíveis; OCR geométrico existente não foi modificado. Verifica extensão **declarada** em relação a CropBox, não autentica fontes nem verifica todos os recortes internos, tarjas, transparências ou anonimização. Fixtures 13+ casos negativos, páginas mistas/seleção, fonte simples/Identity-H/Tr3, Form, texto externo nunca chega ao decoder sintético, browser download/ZIP/zero OCR para omitidas e regressões cumulativas.

- V59: repetidor já existente continua estritamente opcional, somente após Buscar/Abrir explicitamente; não recebe arquivos/importações/transcrições. Envia apenas URL YouTube canônica escolhida e idioma, sem cookies, referrer ou redirecionamentos. HTTPS sem credencial embutida; limite de 30 s por solicitação, 64 MB UTF-8 e 32 milhões de caracteres, máximo 500 itens; erros HTTP, JSON/ID inválidos e respostas inconsistentes rejeitados antes de aceitar o conteúdo. Cancelar interrompe a rede e preserva o que já foi aceito. Não é garantia de funcionamento de terceiros. Testes só com respostas simuladas e navegador sem rede; modo offline preservado.
- Limite de acessibilidade do PDF: [PDF 32000-1 §14.9.4 p. 623](https://opensource.adobe.com/dc-acrobat-sdk-docs/standards/pdfstandards/pdf/PDF32000_2008.pdf#page=623) descreve ActualText como texto equivalente ao conteúdo visual. Este leitor não confirma essa equivalência; não usa /ActualText, /Alt ou /E para substituir o texto extraído nem recuperar alternativas. Testes sintéticos simples, aninhados e vazios mantêm apenas o texto do fluxo mostrado.

- V60: nomes de saída preservam a extensão e marcadores de parcialidade/bloco mesmo com nomes longos, reservam o sufixo de colisão e não alteram o diretório do ZIP. Limites conservadores de 180 unidades UTF-16 e 240 bytes UTF-8 por componente; corte em grafemas quando disponível (fallback por ponto de código, nunca divide par surrogate). Nomes comuns permanecem iguais; colisões NFC/maiúsculas são distinguidas sem normalizar o nome efetivo, e metadado Unicode malformado é omitido, não inventado. Os corpos dos documentos não mudam; somente nomes e rótulos gerados podem ser abreviados. Testes com emoji, acentos compostos, CJK, nomes longos parciais e blocos, colisões, diretório pontuado, downloads e ZIP.

- V61: um único parser valida host YouTube completo e caminho/ID exatos para admissão, origem Markdown, abertura explícita e repetidor. Links sem esquema reconhecidos são convertidos para HTTPS; parâmetros extras, fragmentos e rastreadores não seguem na URL canônica. Rejeita credencial/porta/host semelhante, ID truncado, origem aninhada, caminhos ambíguos e parâmetros v/list duplicados ou conflitantes antes de qualquer solicitação. IDs soltos só quando a entrada contém identificadores explícitos; cole links diretos separados por espaço/linha (não URL aninhado). Abertura somente por clique, sem referrer/opener; formato de ID reconhecido não confirma existência de vídeo/playlist. Testes de navegador com window.open e fetch simulados, sem abrir YouTube real; corpos e modo offline intactos.

- V62: colagem principal, texto por vídeo, arquivos e repetidor usam a mesma admissão Unicode/32 milhões de caracteres por lote/500 itens antes de aceitar conteúdo. Rascunho por item fica separado da legenda admitida, editável mesmo após redesenhar, nunca sobrescrito por busca ou colagem de outro texto. Confirme ao sair da caixa ou no botão Usar texto; se inválido, permanece integral na caixa com aviso e não participa da exportação. Falhas de limite/Unicode são recusadas antes do parser; uma entrada sem falas reconhecidas também permanece rascunho. Rascunhos e textos ficam somente em memória desta aba e não sobrevivem a recarregar; apenas os controles/configurações já existentes são persistidos. Uma legenda avulsa não é atribuída a playlist. Antes de iniciar nova conversão, valida seleção sem apagar resultados anteriores se houver falha. Fixtures sintéticas de Unicode, limites, rascunho, seleção, preflight, recarregamento offline e axe.

- V63: o resumo de cada legenda na fila guarda apenas formato e contagem de palavras em WeakMap efêmero, sem duplicar texto, falas, consulta ou resultado e sem persistência. Desenhar de novo a fila não reparsa todas as legendas anteriores nem cria vetor com milhares de palavras; o cache é atualizado/inutilizado na admissão, substituição ou retirada. A conversão continua interpretando o texto original integral. Benchmark e navegador sintéticos verificam mesma contagem/formato, menos parses nos redraws, invalidação e bytes de exportação inalterados.

- V64: no [PDF 32000-1 §9.3.6 / Tabela 106, pp. 254–255](https://opensource.adobe.com/dc-acrobat-sdk-docs/standards/pdfstandards/pdf/PDF32000_2008.pdf#page=255), Tr 7 usa glifos como recorte, sem pintura própria; pintura posterior pode torná-los visíveis. Como o leitor não comprova essa composição, quando texto não vazio é mostrado nesse modo, omite a página antes de decodificar esse texto ou reconhecer imagens, com nota separada e indicação de cópia autorizada com aparência visível incorporada e conferida. Tr 3 (camada OCR invisível legítima) e demais modos mantêm o caminho anterior. Exceção Type3 da mesma seção somente com estrutura declarada e código simples explicitamente mapeado a CharProc em fluxo atual ([Tabela 112, p. 267](https://opensource.adobe.com/dc-acrobat-sdk-docs/standards/pdfstandards/pdf/PDF32000_2008.pdf#page=267)); não executa glifos nem comprova sua aparência. Type3 sem estrutura/mapeamento confirmado também é omitido nesse modo. Tr 7 nunca usado ou string vazia não exige omissão. Não é detector universal de conteúdo oculto, tarjas, transparências ou anonimização. Fixtures sintéticas independentes de renderização e testes negativos/positivos, formulários, OCR, seleção, busca e ZIP.

- V65: confirmação do intervalo temporal **da busca** exige a linha de timing completa (sem prefixo/sufixo malformado, aceita settings WebVTT e coordenadas SRT reconhecidos sem duplicidade) e atributos TTML exatos, sem duplicação/pseudoatributo/contexto aninhado, sem adivinhar. No TTML com end e dur, só confirma quando o intervalo estabelecido não contradiz o limite mais curto ([W3C WebVTT cue timings/settings](https://www.w3.org/TR/webvtt/) e [W3C TTML2 timing](https://www.w3.org/TR/ttml2/)). Não modifica texto nem marcas históricas TXT/MD; elas não são prova de origem temporal. 128 hashes sintéticos adicionais congelados da V64 (malformados e válidos), além dos 236 anteriores, preservados.

- V66: valida também as strings JSON3 já decodificadas em events[].segs[].utf8, inclusive escapes Unicode, em toda admissão (colagem principal/rascunho, arquivo direto/lote, resposta raw/wrapper do repetidor) e preflight da seleção. Surrogate solto/NUL, mesmo oculto por escape ASCII, recusa o item integralmente com evento/segmento observado; rascunho permanece editável e resultados anteriores não são apagados. O leitor JSON3 também valida antes de construir falas; não inventa U+FFFD, não trunca nem substitui texto. Par surrogate válido, escape literal e U+FFFD literal informado permanecem iguais. Fixtures sintéticas, stubs sem rede, hashes e exportação preservados.
- V67: prova **limitada** de extensão declarada de texto preenchido (Tr0) totalmente fora do BBox de um Form XObject invocado. [PDF 32000-1 §8.10/Tabela 95](https://opensource.adobe.com/dc-acrobat-sdk-docs/standards/pdfstandards/pdf/PDF32000_2008.pdf#page=226) define o BBox como recorte; a aplicação compara caixas envolventes transformadas de FontBBox e avanços declarados contra cada BBox de formulário ancestral, com margem numérica, em geometria interpretada confirmada. Se disjuntas, omite a página antes do decoder desse trecho, com nota separada e sem OCR integrado. **Não usa origem do glifo fora do BBox como prova**: glifos podem se estender para dentro. Não bloqueia genericamente fontes Base14 sem métricas, nem afirma que visibilidade foi verificada nos demais casos (recortes cruzados, ausência de métricas, posição posterior a avanço não confirmado, traço, demais composições, fluxo fora dos limites de prova). Limites de prova adicionais: fluxo até 1 MiB, operandos até 64 KiB, 1 milhão de códigos/página; ao exceder, não inferir exclusão por esta regra. Conferir visualmente e usar cópia autorizada com somente aparência visível já incorporada ao tratar conteúdo sigiloso. Não é renderizador integral, verificador de anonimização ou detector universal de texto oculto. Fixtures fictícias com prova visual independente: texto explicitamente fora, Form rotado, Form aninhado, controle interno, overhang cujo ponto de origem está fora mas o glifo é visível, fontes Base14, Tr3 e seleção. Browser verifica export parcial e zero OCR para omitida, cumulativos preservados.
- V68: mensagens de privacidade/offline e ajuda alinhadas ao comportamento efetivo do app. Conversão local não significa ausência de requisições de rede: navegação/atualização podem buscar recursos estáticos, OCR baixa modelo do mesmo site e repetidor opcional transmite apenas fonte YouTube confirmada/idioma quando acionado. Aviso para salvar/copiar filas, rascunhos e resultados antes de atualizar; notas extensas em seção expansível acessível, sem ampliar serviços. Documentação principal corrigida sobre hífen conservador, CMap da própria fonte, limites do texto nativo/OCR, extração autorizada e ausência de verificação geral de anonimização. Novo teste independente online com servidor local isolado, rotas externas bloqueadas, inputs inventados: registra requisições, confirma apenas GET de recursos estáticos permitidos sem nomes/conteúdo enviado, sem documentos em storage/cache, download local e fila vazia após recarga; teclado/axe/320px. Nenhum algoritmo de conversão ou byte exportado modificado.
- V69: preserva a distinção entre **Unicode Path central explicitamente válido** (0x7075 v1, CRC do nome confirmado, UTF-8 válido) e nome central base CP437 quando esse campo falta ou tem CRC/versão não reconhecidos. Com raw local/central e flags idênticos, alias Unicode local válido isolado não é promovido a nome nem considerado divergência de outro alias ausente; mantém o rótulo do catálogo. Dois aliases declarados e válidos diferentes recusam somente aquele membro. EFS continua determinante; alias local não pode contradizer UTF-8 explícito nem alterar extensão/tipo/estrutura; codificação estendida não confirmável continua recusada. [PKWARE APPNOTE §4.6.9](https://pkware.cachefly.net/webdocs/casestudies/APPNOTE.TXT) fundamenta CRC/versão/encoding. Fixtures fictícias: local isolado, central ausente/CRC antigo/versão desconhecida, central válido e local antigo/ausente, EFS, estrutura, múltiplos membros (um conflito, dois bons), corpos idênticos, nota de importação parcial sem nomes/caminhos e exportação browser preservados. Nenhum alias incerto vira nome da saída.
- V70: a verificação de **origem temporal da busca**, não a conversão histórica, confirma os campos de WebVTT reconhecido pelo cabeçalho somente com largura exigida e ponto/milissegundos de três dígitos ([W3C WebVTT §4.1](https://www.w3.org/TR/webvtt/#webvtt-timestamp)); TTML usa relógio completo HH:MM:SS com ponto decimal quando há fração suportada, ou offset explícito nas unidades já suportadas ([W3C TTML2 §12.3.1](https://www.w3.org/TR/ttml2/#timing-value-timeExpression)). V69 já recusava origem para minutos/segundos ≥60 e JSON3 negativo/excedente; a auditoria provou que campos abreviados, vírgula WebVTT/TTML e fração WebVTT curta ainda eram atribuídos indevidamente. V70 deixa a origem desses casos desconhecida, não corrige/adivinha horário, não modifica texto, marcas, agrupamento, links ou bytes históricos de exportação. Offset válido de 60 segundos não é confundido com campo segundos de relógio inválido. SRT/SBV não recebem novas regras de formato sem comprovação. 20 fixtures, 160 novos hashes congelados da V69, total 524 hashes TXT/MD mais ZIP golden. Busca global/individual browser com trechos literais, export/preview iguais e tempo válido na fronteira 59,999→60s.
- V71: auditoria independente de viewport real revelou que comparar `scrollWidth` com `innerWidth` em Chromium mobile ocultava transbordo (V70 a 320 CSS px: documento 365 px normal, 669 px ao duplicar fontes absolutas; layout de opções/seletores expandia a grade, também fila sem quebra). V71 usa colunas minmax(0,1fr), largura máxima de controles, quebra flex/labels e descrições visíveis de opções curtas, sem ocultar overflow. Retirar item restaura foco no próximo/anterior botão da fila ou entrada de arquivos; limpar fila desloca foco para entrada correspondente. Movimento reduzido elimina deslocamento de hover/arraste além das transições/animação já desativadas. Corrige também promessa indevida de zero rede do cabeçalho, sem alterar conversão. Teste de reflow independente 320/390 CSS px, fonte absoluta 100%/200% (simulação de resize de texto, não dispositivo físico), PDF/legenda/profissional/fila/lote/busca/seleção, teclado, foco, axe e preferência de movimento. Os testes anteriores agora comparam `scrollWidth` a `clientWidth`, não viewport expandido. Nenhum algoritmo/export alterado.
- V72: correção de desempenho comprovada na deduplicação de sobreposição de falas. A busca anterior tentava cortes em ordem decrescente e normalizava palavras repetidamente, custo quadrático: duas falas fictícias sobrepostas de 8.000 palavras cada (~32 mil caracteres), quase iguais mas sem sufixo/prefixo comum, levaram ~1,9–2,1s no V71. Usa comparação direta de chaves em casos pequenos e tabela de prefixos KMP exata nos demais: comparações lineares, sem hash aproximado, sem alterar palavras, cortes, limiar temporal ou preferência de limpeza. Chaves longas são normalizadas uma vez durante o cálculo local; tabela e cache efêmeros, não persistidos. No mesmo ambiente ~7ms para a fixture (não promessa de tempo em todos os aparelhos/documentos). 2.000 comparações diferenciais com referência ingênua, 39.997 chamadas de normalização para 8.000 palavras/cue e chaves longas confirmadas, 18 hashes novos congelados V71 (6 de processamento e 12 TXT/MD), mais 524 comparações TXT/MD anteriores e ZIP golden. Benchmark sintético no Chromium local à CI sem serviços. Não elimina os demais limites de memória/processamento de arquivos grandes.
- V73: cancelamento cooperativo durante interpretação de operadores de uma página PDF longa. Prova sintética V72: fluxo fictício de 2,4 MB / 1,2 milhão de operadores segurava timer de cancelar por ~188ms até concluir a página, devolvia cancelado=false e marcador final. V73 devolve o controle ao navegador em intervalos de ~12ms quando há callback de cancelamento, mantendo limites e verificações; timer sintético tornou-se observável em ~12ms. Por segurança, a página em leitura interrompida não é exportada nem entregue a OCR: a parte restante pode conter regras de visibilidade ainda não processadas. Mantém páginas concluídas antes da interrupção, indicação parcial e nota da página interrompida quando observada. Não promete cancelamento instantâneo dentro de um objeto lexical muito grande, descompressão ou outras etapas indivisíveis. Fixtures de página normal, CropBox, cancelamento na primeira/segunda página, Form interrompido, retry e 4 comparações hash de leitura completa V72 intactas. Browser aciona o botão Cancelar via timer após primeira página, preserva somente página concluída, saída parcial e nova conversão normal; sem arquivo real.

- V74: compartilhamento do link usa endereço da raiz do app, sem query ou fragmento da navegação, inclusive copiar/WhatsApp/e-mail. Textos de convite e metadados descrevem conversão local sem prometer ausência de toda rede. Downloads vinculam a âncora ao documento durante o clique e não alegam que a gravação terminou: navegador não fornece essa confirmação. Teste sintético de parâmetros privados e link copiado, sem contato externo.

- V75: o service worker só instala se a página principal recebida tiver HTTP bem-sucedido, HTML, sem redirecionamento e marcadores do shell da própria versão. Resposta online diferente permanece visível, mas não substitui a cópia offline. Em caso de falha na instalação, mantém a versão anterior; ainda não é verificação criptográfica. Cache indisponível ou quota sem espaço não impede entregar a resposta online. Fixtures de HTML de erro 200, tipo incorreto, versão anterior/seguinte e fallback offline.

### Compatibilidade WebKit (preparação para futura distribuição)
O smoke de CI usa Playwright WebKit, perfil simulado iPhone 13 e viewport 320 CSS px. Testa instalação do service worker, navegação com HTTP 503 e fallback do shell, PDF sintético FlateDecode, download com bytes conferidos, ZIP de dois resultados, legenda VTT, reflow e bloqueio de rotas externas. A emulação `setOffline(true)` do WebKit retornou erro interno do navegador, portanto não conta como comprovação de modo avião em Safari/iOS; o fallback HTTP 503 é uma prova distinta. Chromium mantém os testes offline completos. Não houve iPhone/iPad físico, aprovação em loja, conta Apple ou submissão.

- V76: enquanto existe arquivo, transcrição, rascunho principal, resultado ou processamento nesta aba, um aviso discreto indica que o trabalho é efêmero e o app pede ao navegador confirmação nativa antes de sair. Remove o listener após limpar a sessão, não grava conteúdo nem afirma se download foi concluído. Navegadores móveis podem ignorar beforeunload; não é garantia de persistência e não altera a exportação. Teste sintético de entrada/limpeza e guarda de sessão.

- V77: prévias acima de 200 mil unidades UTF-16 são paginadas em partes de até 12 mil, sem dividir pares surrogate ou CRLF; busca e download continuam sobre o texto integral. Cópia moderna tenta conteúdo completo, mas fallback legado não monta caixa gigante nem seleciona parte como se fosse tudo: orienta baixar o arquivo. Resultados menores mantêm visualização integral e seleção manual. Teste sintético reconstrói todas as partes e compara bytes do download, bloqueio de cópia e marcador final.

- V78: diagnóstico local opcional em Privacidade, modo offline e limites. Testa disponibilidade de APIs de descompressão/compressão, Worker/WebAssembly e cópia (não permissão), consulta apenas shell da versão e seis recursos conhecidos do OCR em caches específicos, sem gravar, transmitir ou abrir documento. Mostra próximos passos e estados não confirmados; presença de cache/APIs não prova modo avião ou reconhecimento. Não bloqueia conversão. Testes sintéticos de APIs presentes/ausentes, cache correto/errado/parcial/recusado, caminhos estritos, rede e storage.

- V79: compartilhamento nativo de um arquivo TXT/MD resultante individual quando o navegador expõe Web Share de arquivos; requer clique, usa somente o resultado local selecionado, sem destinatário predefinido nem transmissão automática. Cancelamento não aciona download/fallback; incompatibilidade/falha mantém resultado e orienta Baixar por ação separada. O app não confirma entrega. Lotes/blocos permanecem com download. Cópia legada limpa textarea efêmero mesmo em exceção e restaura foco; texto vazio não seleciona placeholder. Teste stub de share, cancelamento, incompatibilidade, erro, PDF/legenda byte a byte e exceção de clipboard, sem chamadas externas. Não é comprovação de share em iOS físico.

- V80: seção opcional DEMO com PDF nativo original fictício e legenda VTT original fictícia. Preset de leitura sem limpeza em PDF e geral da legenda, TXT/Markdown; usa leitores/formatadores locais sem tocar opções, filas, rascunhos ou resultados pessoais. Baixar entrada ou resultado é ação separada, limpar apaga só demo. Nada persiste nem chama rede; teste offline após precache Chromium e teste de coexistência de filas/rascunho/resultados, reflow/axe 320px. O exemplo não testa OCR nem constitui certificação de dispositivo.

- V81: fila PDF grande paginada em 40 cartões exibidos, numeração e contagem globais, primeira/anterior/próxima/última e ordenação global. Remover mantém foco na posição seguinte ou anterior válida e ajusta última página. A conversão e ZIP sempre usam a fila inteira; não restringem à página mostrada. Admissão por Sets conserva exatamente identidade/ordem e aviso de nome+tamanho iguais, sem deduplicar arquivos distintos. Testes identidade/ordem 6 mil sintéticos, navegador 82 arquivos/40 linhas, remoção 2, ordenação e 80 resultados ZIP com homônimo, reflow/axe 320.

- V82: fila de transcrições paginada visualmente em 40 cartões, numeração/contagens/seleção globais. Rascunhos por item, incluindo inválidos, passam entre páginas em memória sem substituir transcrições; remoção restaura foco e páginas se ajustam. Busca/expansão/importação/conversão/ZIP continuam usando toda a fila/seleção, limite 500 inalterado. Teste 501 sintéticos com 500 admitidos, primeira/última página e seleção global, outro lote 42 prontos+1 pendente, rascunho inválido preservado, remoção/foco, 40 selecionados convertidos/exportados e axe/reflow 320 px.

### Controle de CI
Em pushes de branches de trabalho, o workflow cancela só uma validação obsoleta do mesmo workflow/ref. `master`, `main`, tags e PRs têm grupo exclusivo por `run_id` e não são cancelados por pushes diferentes. Job de regressão tem timeout de 15 minutos (WebKit 10 minutos); falhas de download/instalação devem ser reexecutadas, nunca ignoradas. A validação completa do SHA final da branch, do PR e de master continua obrigatória. Sem mudança no runtime V82.

- V83: medidas de texto em pontos Unicode e bytes UTF-8 reais sem cópia integral na memória; entrada/saída na ficha e total de bytes nos resultados individuais do lote (sem embalagens ZIP/conjunto). PDF mostra redução, aumento ou igualdade em bytes; saída inclui notas e estimativa de tokens é aproximação do texto final, não de modelo específico. Legenda rotula diferença em quantidade de palavras, não tamanho de arquivo. Aviso de lote grande indica bytes de saída, não memória real. Tests acentos/emoji/CRLF/surrogate, iguais/maior/menor/<1%, PDF comprimido com saída maior, downloads e totais exatos, sem alterar exportações.

- V84: metadados de apresentação com canonical/OG URL e ícone absoluto da mesma origem, descrição de conversão local sem promessa de OCR perfeito ou ausência de rede. Sitemap atualizado. Identidade de manifesto explícita /pdf-ia/ coincide com o start_url resolvido anterior conforme [W3C Web App Manifest, id](https://www.w3.org/TR/appmanifest/#id-member) e [Chrome manifest id](https://developer.chrome.com/docs/capabilities/pwa-manifest-id). start_url, scope, display e ícones inalterados; teste Chromium CDP compara manifesto antigo sem id e novo, identidade computada no manifesto processado por Chrome (Page.getAppId retorna vazio no headless). Não comprova migração de instalação em aparelho físico. Screenshots sintéticos locais do DEMO em CI para futura avaliação, sem divulgação, submissão à loja ou dados pessoais.

- V85: PDFs acima de 4 MiB são lidos localmente em fatias com progresso e pontos de cancelamento antes/depois de cada leitura. O extrator ainda exige o arquivo completo em memória, sem promessa de redução de pico ou cancelamento imediato de uma fatia em andamento. Um documento interrompido na leitura não chega ao extrator; resultados concluídos permanecem com status de lote parcial e a fila pode ser tentada novamente. Limite de 512 MiB preservado. Lote parcial com apenas um resultado também exibe ZIP/conjunto com nota explícita, sem alterar o download individual.

- V86: importação ZIP local também usa leitura cooperativa em fatias de 4 MiB antes do catálogo. Cancelamento nessa etapa registra a fonte atual e as demais ainda não inspecionadas, sem afirmar quantidade de PDFs nem erro de estrutura. PDFs anteriores permanecem na fila; para uma nova tentativa sem histórico, limpar a fila e selecionar as fontes novamente. Limites, catálogo, CRC, validação e extração ZIP inalterados.

- V87: os seis ativos OCR fixos do repositório têm tamanho e SHA-256 verificados pelo service worker na leitura, rede e migração, com limite de leitura ao tamanho esperado. Cache OCR isolado r2; migração dos legados usa apenas ativos exatos, sem download automático, e preserva cache legado em caso de falha de armazenamento, inclusive uso de cópia legada novamente validada sem depender de duplicá-la. Ativo inválido é recusado, não cacheado; a requisição OCR online ignora a cache HTTP para não repetir um 200 inválido; falha de cache não impede OCR online com bytes válidos. Scripts com falha podem ser tentados novamente por ação do usuário. Não é verificação de segurança de documentos, bibliotecas de terceiros ou qualidade do reconhecimento.

- V88: DEMO OCR explícita gera PDF local somente com imagem JPEG original fictícia, sem camada de texto, usando reconhecimento real. Avisa sobre recursos estáticos (~5 MB, variantes podem diferir), resultado pode conter erros. Cancelamento cooperativo após etapa atual, sem exportar resultado interrompido. Compartilha motor OCR exclusivamente, sem competir com conversão real e sem alterar filas/rascunhos/resultados. Entrada e TXT/MD disponíveis apenas ao concluir, limpeza só DEMO. Teste online e offline após uso/precache, não certifica todos os PDFs nem modo avião físico.

- V89: lotes de transcrições interrompidos/com falhas têm nota interna no ZIP e arquivo conjunto, com contagem da conversão (não da importação nem da seleção posterior), sem nomes/conteúdo dos omitidos. Um só resultado parcial já disponibiliza o pacote anotado; zero ou um completo permanecem sem pacote coletivo; cancelar após o último resultado pronto não torna uma conversão integral parcial. Seleção separada e resultados individuais inalterados, lotes completos sem nota nova.

- V90: a origem de importação local de transcrições registra somente contagens observadas de fontes com extensão não admitida, recusadas ou não inspecionadas e de entradas de JSON de lote identificado recusadas/não processadas. Identificador inválido mantido sem link não é omissão. Aviso da fila e snapshot efêmero no início da conversão são separados; importação posterior não altera resultados antigos. ZIP/conjunto anotados quando a origem local incompleta é conhecida, inclusive um resultado completo, sem rotular a conversão como parcial. Nota de seleção e parcialidade da conversão independentes, sem nomes/conteúdo omitidos; downloads individuais e completos de origem limpa inalterados. Não descreve origem remota nem estima quantidade de transcrições desconhecidas.

- V91: leitura cooperativa local de legendas acima de 4 MiB usa o mesmo leitor de PDF/ZIP, com callback de cancelamento independente de cada fluxo, progresso do arquivo atual e bytes exatos antes da decodificação. Limites de 64 MiB/32 milhões de caracteres/500 itens inalterados. Cancelar antes do decoder não tenta ler/validar JSON truncado: fonte atual e posteriores permanecem não inspecionadas, anteriores mantidas. A nova tentativa é explícita; não há promessa de menor pico de RAM ou interrupção instantânea de uma fatia.

- V92: progresso real de reconhecimento OCR usa eventos do motor na página/arquivo ativo (também carregamento/preparação). Callback atualizado a cada página, geração do worker ignora mensagens antigas; cancelamento não volta a exibir progresso como se reconhecesse e mantém a nota parcial. A próxima conversão é liberada após o desligamento do worker; não promete interromper instantaneamente o reconhecimento atual. Nenhuma mudança na composição, algoritmo, limiar ou texto de OCR.
