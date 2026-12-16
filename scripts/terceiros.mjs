// Põe em public/terceiros/ o MediaPipe e a libheif, que o browser só descarrega quando precisa.
// Os pacotes vêm do npm com versão fixa; o modelo da cara vem da Google. Cada ficheiro é confirmado por sha256.
// O MediaPipe envia métricas de uso para a Google. Aqui esse envio é desligado, e se o código a alterar
// não for exatamente o esperado o script falha, para nunca se publicar uma versão que envie dados.
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const NPM = join(RAIZ, 'node_modules'), DESTINO = join(RAIZ, 'public/terceiros');
const MP = '@mediapipe/tasks-vision', MODELO = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

const sha = (b) => createHash('sha256').update(b).digest('hex');
const doNpm = (caminho) => () => readFile(join(NPM, caminho));

async function descarregar(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url} respondeu ${r.status}`);
  return Buffer.from(await r.arrayBuffer());
}

const AVISO = '/* @mediapipe/tasks-vision 1.3.0, Apache-2.0. ALTERADO pelo tempooo: o envio de telemetria foi desligado (função send). */\n';
const ALTERACOES = [
  ['async send(t,e,r){var n=!!t.keepalive', 'async send(t,e,r){return void e?.("");var n=!!t.keepalive'],
  ['"https://odml.pa.googleapis.com/v1/log"', '"about:blank"'],
];

async function semMetricas() {
  let s = (await readFile(join(NPM, MP, 'vision_bundle.mjs'))).toString('utf8');
  for (const [de, para] of ALTERACOES) {
    if (s.split(de).length !== 2) throw new Error(`não encontrei, uma só vez, o código das métricas a desligar: ${de}`);
    s = s.replace(de, () => para);
  }
  return Buffer.from(AVISO + s, 'utf8');
}

const FICHEIROS = [
  ['mediapipe/vision_bundle.mjs', '1685faa79e62e83d4970d308132588a3ab0fb03e9d97d42e835b9fe11c851b99', semMetricas],
  ['mediapipe/vision_wasm_internal.js', '63ccda62678e13d5070d638e067406717c299a6e72936979d7c6efc4ae9c272d', doNpm(`${MP}/wasm/vision_wasm_internal.js`)],
  ['mediapipe/vision_wasm_internal.wasm', 'c17c385bfc0000852dacf350f92c19a0e4bc353c2e17d96a866259bc9f68fe8e', doNpm(`${MP}/wasm/vision_wasm_internal.wasm`)],
  ['mediapipe/face_landmarker.task', '64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff', () => descarregar(MODELO)],
  ['mediapipe/LICENSE', '8707eef0533987efc5b155d64761eeb6e20793f50b9bd1a68dad1cf4719d0ed8', doNpm(`${MP}/LICENSE`)],
  ['mediapipe/NOTICE', '62b454ca2d54c648503d8b90f0143a223ca1152b328b3fb4a7c13286f6a574ff', doNpm(`${MP}/NOTICE`)],
  ['libheif/libheif-bundle.js', 'b69c1ec3b286129c1902ccbec9722d2690aa8e1744114c755238cc00393761aa', doNpm('libheif-js/libheif-wasm/libheif-bundle.js')],
  ['libheif/LICENSE', 'fa81ce652315b013359d6e8e4744335f31a50c7c192907176d3632f78a3b4596', doNpm('libheif-js/libheif-wasm/LICENSE')],
];

try {
  for (const [nome, esperado, obter] of FICHEIROS) {
    const destino = join(DESTINO, nome), atual = await readFile(destino).catch(() => null);
    if (atual && sha(atual) === esperado) continue;
    const novo = await obter();
    if (sha(novo) !== esperado) throw new Error(`${nome} não é o ficheiro esperado (sha256 ${sha(novo)})`);
    await mkdir(dirname(destino), { recursive: true });
    await writeFile(destino, novo);
    console.log(`terceiros: ${nome}`);
  }
} catch (e) {
  console.error(`terceiros: ${e.message}`);
  process.exit(1);
}
