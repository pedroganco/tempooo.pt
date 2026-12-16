# tempooo

[![Estado do site](https://img.shields.io/website?url=https%3A%2F%2Ftempooo.pt&label=tempooo.pt&up_message=no%20ar&down_message=em%20baixo&up_color=1c1d1f)](https://tempooo.pt) [![Licença MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-1c1d1f)](LICENSE) [![Os dados ficam no aparelho](https://img.shields.io/badge/dados-s%C3%B3%20no%20teu%20aparelho-cf3a14)](#privacidade)

A tua vida em pontos. Dizes quando nasceste e vês os meses, as semanas ou os dias que já viveste. Marcas os momentos que contam, juntas fotografias e ficas com um livro, imagens para partilhar e um vídeo da tua cara a mudar com os anos.

**[Começar a minha](https://tempooo.pt)** · **[Ver um exemplo](https://tempooo.pt/?exemplo)** · [English](README.en.md)

[![O mapa de uma vida em semanas: uma linha de pontos por ano, com 24 marcos a vermelho](.github/imagens/mapa.png)](https://tempooo.pt/?exemplo)

## O que faz

Cada ponto do mapa é uma semana, e cada linha um ano. Os pontos vermelhos são os marcos: têm data, categoria, uma nota e uma fotografia, se quiseres.

Os marcos fazem um livro, que se desenha à tua frente e se folheia.

[![O livro aberto: uma fotografia à esquerda, o texto do marco à direita](.github/imagens/livro.png)](https://tempooo.pt/?exemplo)

Com uma fotografia por ano, o site faz o vídeo no próprio browser. Funciona também no telemóvel.

| O vídeo | No telemóvel |
|:---:|:---:|
| <img src=".github/imagens/video.gif" width="320" alt="Vídeo da mesma cara a mudar, de bebé aos 40 anos"> | <img src=".github/imagens/telemovel.png" width="320" alt="O mapa da vida no ecrã de um telemóvel"> |

A pessoa das imagens não existe: as fotografias foram geradas por IA. É a vida que se abre em [tempooo.pt/?exemplo](https://tempooo.pt/?exemplo).

## Privacidade

Tudo acontece no browser. A data, os textos e as fotografias ficam guardados no aparelho (IndexedDB) e não são enviados para lado nenhum. Não há contas nem servidor com dados. Quem limpar os dados do browser perde o que lá tinha, e alguns browsers, como o Safari, podem apagá-los sozinhos ao fim de algum tempo sem visitas.

"Guardar uma cópia" faz um zip com tudo, que se volta a abrir no site.

É uma prova de conceito. Foi testada sobretudo no Chrome.

## Correr

Precisas do Node 22 ou mais recente.

```bash
npm install
npm run dev     # http://127.0.0.1:3070
```

Em `/?exemplo` abre a vida de exemplo.

Na primeira vez, `npm run dev` e `npm run build` descarregam o modelo que encontra a cara nas fotografias (3,6 MB) e preparam as bibliotecas em `public/terceiros/`. O script está em `scripts/terceiros.mjs`.

Para produção: `npm run build && npm start`. A partilha de ficheiros e a gravação do vídeo só funcionam em HTTPS ou em `localhost`.

## Como está feito

- `src/motor/`: a aplicação, em JavaScript sem dependências. `pontos.js` trata da entrada, do mapa e dos marcos, `fotografia.js` do recorte, `partilha.js` das imagens, `livro.js` do livro, `morfose.js` e `mp4.js` do vídeo, `som.js` do som.
- `src/lib/`: guardar e ler no aparelho (`armazem.ts`) e a cópia em ficheiro (`copia.ts`, `zip.ts`).
- `legal/`: privacidade, termos e licenças.
- `src/desenho/`: CSS e letra.
- `marca/`: logótipo, ícone e mascote.
- `next.config.ts`: a política de segurança que impede pedidos para fora.

O Next.js serve a página e pouco mais.

## Publicar a tua versão

Troca o nome e o conteúdo de `marca/`, e define o endereço que vai escrito nas imagens e no vídeo:

```bash
NEXT_PUBLIC_ENDERECO=exemplo.pt npm run build
```

Troca também os textos de `legal/`, as ligações de `src/lib/legais.ts`, a identificação no rodapé (`src/motor/marcacao.ts`) e o endereço em `src/app/layout.tsx`: os que lá estão são de quem explora o tempooo.pt. Há um `Dockerfile` que escuta na porta 3000.

## Faz a tua

Faz um fork e leva isto para onde quiseres: muda, corta, acrescenta, vende. Só te peço que dês à tua versão um nome, um logótipo e uma mascote teus, porque o Tempooo e o Pingo ficam por cá ([marca/LICENSE.md](marca/LICENSE.md)). As bibliotecas, a letra e as imagens de exemplo seguem as suas próprias regras ([TERCEIROS.md](TERCEIROS.md)).

Não precisas de me mencionar na tua página. A licença só pede que o aviso de copyright e o texto da MIT acompanhem as cópias do código. Uma menção é bem-vinda: [Pedro Ganço](https://www.instagram.com/pedroganco.ai).

Feedback e contribuições são bem-vindos, desde que isto continue simples: vê [CONTRIBUTING.md](CONTRIBUTING.md) e o [código de conduta](CODE_OF_CONDUCT.md).

## Licença

O código está sob a licença [MIT](LICENSE). O nome, o logótipo e a mascote ficam de fora: vê [marca/LICENSE.md](marca/LICENSE.md). As bibliotecas, a letra e os dados de terceiros mantêm as suas licenças: vê [TERCEIROS.md](TERCEIROS.md).

Construído por [Pedro Ganço](https://www.instagram.com/pedroganco.ai).
