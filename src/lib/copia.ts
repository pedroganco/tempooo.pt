// A cópia em ficheiro: um zip com vida.json e a pasta fotografias/, que se abre sem o site.
// O ficheiro que volta não é de confiança: tudo o que se usa é reconstruído campo a campo, e o que não se reconhece fica de fora.
import { trocar, type Estado, type Imagem } from "./armazem";
import { Estragado, TETO, escreverZip, lerZip } from "./zip";

const VERSAO = 1;
const DIA = 864e5;
const MAX_TEXTO = 20 * 2 ** 20; // vida.json: uma vida com milhares de marcos e notas fica muito abaixo
const MAX_FOTO = 12 * 2 ** 20; // a app grava até 2000 px, quase sempre abaixo de 3 MB
// Uma vida gravada pesa em cada abertura do site, por isso um ficheiro forjado não pode deixar lá milhares de coisas.
const MAX_MARCOS = 2100; // a app para nos 2000 (pontos.js)
const MAX_SOLTAS = 10000;

/** Um erro com a frase que a pessoa vê. */
export class ErroDeCopia extends Error {}
const NAO_E_NOSSO = "Este ficheiro não é uma cópia do Tempooo.";
const ESTRAGADO = "Este ficheiro está estragado e não abre.";
const GRANDE = "Este ficheiro é grande demais para ser uma cópia do Tempooo.";
const NAO_CABE = "As tuas fotografias passam de 1 GB e não cabem numa cópia.";
const MAIS_RECENTE = "Esta cópia foi feita numa versão mais recente. Recarrega a página e tenta outra vez.";

export async function fazer(e: Estado): Promise<{ ficheiro: File; feita: string }> {
  const agora = new Date();
  const caminhos = new Map<string, string>();
  e.fotos.forEach((f, i) => {
    const n = String(i + 1).padStart(3, "0");
    caminhos.set(f.url, `fotografias/${n}.jpg`);
    if (!caminhos.has(f.orig)) caminhos.set(f.orig, `fotografias/${n}-original.jpg`);
  });
  const vida: Partial<Estado> = trocar(e, (u) => caminhos.get(u));
  delete vida.copia;
  const texto = JSON.stringify({ formato: "tempooo", versao: VERSAO, feita: agora.toISOString(), vida }, null, 2);
  const entradas = [{ nome: "vida.json", bytes: new TextEncoder().encode(texto) }];
  for (const [url, nome] of caminhos) entradas.push({ nome, bytes: new Uint8Array(await (await fetch(url)).arrayBuffer()) });
  if (entradas.reduce((s, x) => s + x.bytes.length + 200, 0) > TETO) throw new ErroDeCopia(NAO_CABE);
  const p = (n: number) => String(n).padStart(2, "0");
  const nome = `tempooo-${agora.getFullYear()}-${p(agora.getMonth() + 1)}-${p(agora.getDate())}.zip`;
  return { ficheiro: new File([escreverZip(entradas, agora)], nome, { type: "application/zip" }), feita: agora.toISOString() };
}

/**
 * Só JPEG, que é o que a app grava, e até 4096 px por lado: um ficheiro pequeno pode descomprimir para gigabytes.
 * Devolve uma imagem nova só com os segmentos que a desenham. Metadados, perfis de cor, miniaturas e o que vier escondido
 * depois do fim não passam. O que o canvas não escreve (bytes de enchimento, marcadores estranhos, dois quadros) é recusado,
 * para esta leitura e a do browser nunca verem coisas diferentes.
 */
export function limparJpeg(b: Uint8Array): Uint8Array<ArrayBuffer> | null {
  if (b[0] !== 0xff || b[1] !== 0xd8) return null;
  const partes = [b.subarray(0, 2)];
  let quadros = 0;
  let passagens = 0;
  let area = 0;
  for (let p = 2; p + 1 < b.length; ) {
    if (b[p] !== 0xff) return null;
    const m = b[p + 1];
    if (m === 0xd9) {
      if (!passagens) return null;
      partes.push(b.subarray(p, p + 2));
      const total = partes.reduce((s, x) => s + x.length, 0);
      if (total > area * 3 + 65536) return null; // mais bytes do que a imagem tem sem compressão: é enchimento
      const limpa = new Uint8Array(total);
      let n = 0;
      for (const x of partes) {
        limpa.set(x, n);
        n += x.length;
      }
      return limpa;
    }
    const tamanho = (b[p + 2] << 8) | b[p + 3];
    let fim = p + 2 + tamanho;
    if (tamanho < 2 || fim > b.length) return null;
    const quadro = m >= 0xc0 && m <= 0xc2;
    const desenha = quadro || m === 0xc4 || m === 0xdb || m === 0xdd || m === 0xda; // tabelas, intervalos e dados
    const cor = (m === 0xe0 && tamanho === 16) || (m === 0xee && tamanho === 14); // JFIF e Adobe dizem como ler as cores
    if (!desenha && !(m >= 0xe0 && m <= 0xef) && m !== 0xfe) return null;
    if (quadro) {
      const alto = (b[p + 5] << 8) | b[p + 6];
      const largo = (b[p + 7] << 8) | b[p + 8];
      area = alto * largo;
      if (tamanho < 8 || quadros++ || !alto || !largo || alto > 4096 || largo > 4096) return null;
    }
    if (m === 0xda) {
      // um JPEG progressivo normal tem cerca de 10 passagens; milhares delas servem só para prender o processador
      if (!quadros || ++passagens > 30) return null;
      for (;;) {
        fim = b.indexOf(0xff, fim);
        if (fim < 0 || fim + 1 >= b.length) return null;
        const s = b[fim + 1];
        if (s !== 0 && (s < 0xd0 || s > 0xd7)) break;
        fim += 2;
      }
    }
    if (desenha || cor) partes.push(b.subarray(p, fim));
    p = fim;
  }
  return null;
}

type Solto = Record<string, unknown>;
const objeto = (x: unknown): Solto => {
  if (typeof x !== "object" || !x || Array.isArray(x)) throw new Estragado("falta um objeto");
  return x as Solto;
};
const lista = (x: unknown, max: number): unknown[] => {
  if (!Array.isArray(x) || x.length > max) throw new Estragado("falta uma lista");
  return x;
};
const texto = (x: unknown, max: number) => {
  if (typeof x !== "string") throw new Estragado("falta um texto");
  // caracteres de controlo e os que invertem a direção da escrita só servem para disfarçar texto
  return x.replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, "").slice(0, max);
};
/** Nomes: a app nunca os grava vazios, e conta com isso. */
const nome = (x: unknown, max: number) => {
  const t = texto(x, max).trim();
  if (!t) throw new Estragado("falta um nome");
  return t;
};
const numero = (x: unknown, min: number, max: number) => {
  if (typeof x !== "number" || !Number.isFinite(x)) throw new Estragado("falta um número");
  return Math.min(max, Math.max(min, x));
};
const dia = (x: unknown) => {
  // a app aceita nascimentos até há 100 anos; a folga é para cópias antigas e relógios adiantados
  if (typeof x !== "number" || !Number.isInteger(x / DIA) || Math.abs(Date.now() - x) > 130 * 366 * DIA) throw new Estragado("data impossível");
  return x;
};

export type Aberta = { vida: Estado; imagens: Map<string, Imagem>; faltam: number };

async function abrirMesmo(f: Blob, icones: object): Promise<Aberta> {
  if (f.size > TETO) throw new ErroDeCopia(GRANDE);
  const zip = await lerZip(f);
  // Quem descomprimiu e voltou a comprimir pode ter tudo dentro de uma pasta, com __MACOSX ao lado.
  const json = [...(zip?.keys() ?? [])].filter((n) => /(^|\/)vida\.json$/.test(n) && !n.startsWith("__MACOSX/")).sort((a, b) => a.length - b.length)[0];
  if (!zip || !json) throw new ErroDeCopia(NAO_E_NOSSO);
  const pasta = json.slice(0, -"vida.json".length);
  const raiz = objeto(JSON.parse(new TextDecoder().decode(await zip.get(json)!(MAX_TEXTO))));
  if (raiz.formato !== "tempooo") throw new ErroDeCopia(NAO_E_NOSSO);
  if (typeof raiz.versao !== "number") throw new Estragado("falta a versão");
  if (raiz.versao > VERSAO) throw new ErroDeCopia(MAIS_RECENTE);
  const feita = texto(raiz.feita, 40);
  if (Number.isNaN(Date.parse(feita))) throw new Estragado("falta a data");
  const v = objeto(raiz.vida);

  // fotografias: só as que a vida usa, e só se os bytes forem mesmo de uma imagem
  const imagens = new Map<string, Imagem>();
  const lidas = new Map<string, boolean>();
  async function imagem(x: unknown): Promise<string | null> {
    const nome = texto(x, 200);
    if (!lidas.has(nome)) {
      const b = await zip!.get(pasta + nome)?.(MAX_FOTO);
      const limpa = b ? limparJpeg(b) : null;
      lidas.set(nome, !!limpa);
      if (limpa) imagens.set(nome, { bytes: limpa.buffer, tipo: "image/jpeg" });
    }
    return lidas.get(nome) ? nome : null;
  }
  const fotos: Estado["fotos"] = [];
  let faltam = 0;
  for (const x of lista(v.fotos, 5000)) {
    const o = objeto(x);
    const k = objeto(o.k);
    const url = await imagem(o.url);
    if (!url) {
      faltam++;
      continue;
    }
    const orig = await imagem(o.orig);
    // sem a original, o enquadramento já não quer dizer nada: a recortada passa a ser a inteira
    fotos.push(
      orig
        ? { url, orig, k: { x: numero(k.x, -50, 50), y: numero(k.y, -50, 50), z: numero(k.z, 1, 5) } }
        : { url, orig: url, k: { x: 0, y: 0, z: 1 } },
    );
  }
  if (new Set(fotos.map((x) => x.url)).size !== fotos.length) throw new Estragado("fotografias repetidas");
  const ha = new Set(fotos.map((x) => x.url));

  const cats = lista(v.cats, 500).map((x) => {
    const o = objeto(x);
    const icone = typeof o.icone === "string" && Object.hasOwn(icones, o.icone) ? o.icone : null;
    if (typeof o.id !== "string" || !/^c\d{1,9}$/.test(o.id)) throw new Estragado("categoria sem id");
    return { id: o.id, nome: nome(o.nome, 24), icone };
  });
  const idsCats = new Set(cats.map((c) => c.id));
  if (idsCats.size !== cats.length) throw new Estragado("categorias repetidas");

  const nasc = dia(v.nasc);
  if (nasc > Date.now() + 2 * DIA) throw new Estragado("ainda não nasceu");
  const marcos = lista(v.marcos, MAX_MARCOS)
    .map((x) => {
      const o = objeto(x);
      return {
        d: dia(o.d),
        nome: nome(o.nome, 40),
        ...(o.nota == null ? {} : { nota: texto(o.nota, 240) }),
        foto: typeof o.foto === "string" && ha.has(o.foto) ? o.foto : null,
        cat: typeof o.cat === "string" && idsCats.has(o.cat) ? o.cat : null,
        ...(o.nasc === true ? { nasc: true } : {}),
      };
    })
    .sort((a, b) => a.d - b.d);
  const nascimentos = marcos.filter((m) => m.nasc);
  if (nascimentos.length !== 1 || nascimentos[0].d !== nasc) throw new Estragado("falta o nascimento");
  if (marcos.some((m) => m.d < nasc || m.d > Date.now() + 2 * DIA)) throw new Estragado("marco antes de nascer ou no futuro");

  const anos = (x: unknown) => Object.entries(objeto(x)).filter(([a]) => /^[12]\d{3}$/.test(a));
  const soltas = Object.fromEntries(
    anos(v.soltas)
      .map(([a, l]) => [a, [...new Set(lista(l, 5000).filter((f): f is string => typeof f === "string" && ha.has(f)))]] as [string, string[]])
      .filter(([, l]) => l.length),
  );
  if (Object.values(soltas).flat().length > MAX_SOLTAS) throw new Estragado("fotografias soltas a mais");
  const usadas = new Set([...marcos.map((m) => m.foto), ...Object.values(soltas).flat()]);
  const escolhida = Object.fromEntries(anos(v.escolhida).filter((p): p is [string, string] => p[1] === "" || (typeof p[1] === "string" && usadas.has(p[1]))));
  // recortes só do ano: têm de sair da mesma original que uma fotografia em uso
  const origs = new Set(fotos.filter((x) => usadas.has(x.url)).map((x) => x.orig));
  const origDe = new Map(fotos.map((x) => [x.url, x.orig]));
  const doAno = Object.entries(objeto(v.doAno ?? {})).filter((p): p is [string, string] => typeof p[1] === "string" && origs.has(p[0]) && origDe.get(p[1]) === p[0]);
  for (const [, url] of doAno) usadas.add(url);
  const ficam = fotos.filter((x) => usadas.has(x.url));
  const precisas = new Set(ficam.flatMap((x) => [x.url, x.orig]));
  for (const nome of imagens.keys()) if (!precisas.has(nome)) imagens.delete(nome);

  return {
    imagens,
    faltam,
    vida: {
      nasc,
      idade: Math.round(numero(v.idade, 1, 130)),
      vista: ["meses", "semanas", "dias"].includes(v.vista as string) ? (v.vista as string) : "semanas",
      cats,
      seguinte: Math.max(-1, ...cats.map((c) => +c.id.slice(1))) + 1,
      avisado: v.avisado === true,
      marcos,
      soltas,
      escolhida,
      ...(doAno.length ? { doAno: Object.fromEntries(doAno) } : {}),
      fotos: ficam,
      copia: { feita, marca: "" },
    },
  };
}

/** Lê e valida o ficheiro inteiro, sem mexer no que está guardado. Falha sempre com um ErroDeCopia. */
export async function abrir(f: Blob, icones: object): Promise<Aberta> {
  try {
    return await abrirMesmo(f, icones);
  } catch (e) {
    if (e instanceof ErroDeCopia) throw e;
    console.error(e);
    throw new ErroDeCopia(ESTRAGADO);
  }
}
