# Código, letra e imagens de terceiros

Nada do que está nesta lista fica sob a licença MIT deste repositório. O MediaPipe, o modelo e a libheif não estão no repositório: `scripts/terceiros.mjs` põe-nos em `public/terceiros/`, com as licenças ao lado. Quem publicar o site está a distribuir uma cópia e tem de manter essas licenças acessíveis.

| Componente | Versão | Licença | Origem |
|---|---|---|---|
| MediaPipe Tasks Vision | 1.3.0, alterado | Apache 2.0, com `NOTICE` | https://www.npmjs.com/package/@mediapipe/tasks-vision |
| Modelo `face_landmarker.task` | float16, 1 | publicado pela Google com o MediaPipe; a licença do ficheiro está por confirmar | https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task |
| libheif, pela libheif-js | 1.23.7, sem alterações | LGPL 3.0 | https://github.com/strukturag/libheif/tree/v1.23.7, https://github.com/catdad-experiments/libheif-js, https://github.com/catdad-experiments/libheif-emscripten/releases/tag/v1.23.7 |
| libde265, dentro do ficheiro da libheif | 1.0.15, segundo o script de construção da libheif | LGPL 3.0 | https://github.com/strukturag/libde265 |
| Schibsted Grotesk | variável, em woff2 | OFL 1.1, Copyright 2023 The Schibsted-Grotesk Project Authors | https://github.com/google/fonts/tree/main/ofl/schibstedgrotesk |

Os textos das licenças estão em `public/licencas/`.

## O que mudámos no MediaPipe

A biblioteca envia métricas de uso para a Google de minuto a minuto. O script desliga esse envio no `vision_bundle.mjs` e assinala a alteração no início do ficheiro. Se o código não for o esperado, o script falha. Para mudar de versão, rever as alterações, atualizar os sha256 e confirmar no separador de rede do browser, durante mais de um minuto com o vídeo aberto, que não há pedidos para fora.

## Fotografias de exemplo

As de `public/exemplo/` foram geradas por IA e não mostram ninguém real. Os metadados dizem-no: não as recomprimas sem os manter.
