// Um zip mínimo: escreve sem compressão (os JPEG já vêm comprimidos) e lê entradas guardadas ou comprimidas com deflate.

export const TETO = 2 ** 30; // 1 GB já descomprimido: muito acima de uma vida real, e trava um ficheiro feito para encher a memória

const ENTRADAS = 12000; // vida.json e duas fotografias por cada uma das 5000 que uma cópia pode ter, com folga

export type Leitor = (max: number) => Promise<Uint8Array<ArrayBuffer>>;
export class Estragado extends Error {}

const TABELA = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n;
});
function crc32(b: Uint8Array) {
  let c = ~0;
  for (let i = 0; i < b.length; i++) c = TABELA[(c ^ b[i]) & 255] ^ (c >>> 8);
  return ~c >>> 0;
}

export function escreverZip(entradas: { nome: string; bytes: Uint8Array<ArrayBuffer> }[], data = new Date()): Blob {
  const hora = (data.getHours() << 11) | (data.getMinutes() << 5) | (data.getSeconds() >> 1);
  const dia = ((data.getFullYear() - 1980) << 9) | ((data.getMonth() + 1) << 5) | data.getDate();
  const partes: BlobPart[] = [];
  const indice: BlobPart[] = [];
  let pos = 0;
  let tamanhoIndice = 0;
  for (const { nome, bytes } of entradas) {
    const n = new TextEncoder().encode(nome);
    // os 26 bytes que o cabeçalho de cada ficheiro e o índice têm em comum: versão, UTF-8, sem compressão, data, crc e tamanhos
    const comum = new DataView(new ArrayBuffer(26));
    [20, 0x800, 0, hora, dia].forEach((v, i) => comum.setUint16(i * 2, v, true));
    [crc32(bytes), bytes.length, bytes.length].forEach((v, i) => comum.setUint32(10 + i * 4, v, true));
    comum.setUint16(22, n.length, true);
    partes.push(new Uint8Array([0x50, 0x4b, 3, 4]), comum.buffer, n, bytes);
    const resto = new DataView(new ArrayBuffer(14));
    resto.setUint32(10, pos, true);
    indice.push(new Uint8Array([0x50, 0x4b, 1, 2, 20, 0]), comum.buffer, resto.buffer, n);
    pos += 30 + n.length + bytes.length;
    tamanhoIndice += 46 + n.length;
  }
  const fim = new DataView(new ArrayBuffer(22));
  fim.setUint32(0, 0x06054b50, true);
  fim.setUint16(8, entradas.length, true);
  fim.setUint16(10, entradas.length, true);
  fim.setUint32(12, tamanhoIndice, true);
  fim.setUint32(16, pos, true);
  return new Blob([...partes, ...indice, fim], { type: "application/zip" });
}

async function descomprimir(b: Uint8Array<ArrayBuffer>, tamanho: number) {
  const saida = new Uint8Array(tamanho);
  let n = 0;
  const r = new Blob([b]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
  for (;;) {
    const { done, value } = await r.read();
    if (done) break;
    if (n + value.length > tamanho) {
      await r.cancel();
      throw new Estragado("sai mais do que o índice diz");
    }
    saida.set(value, n);
    n += value.length;
  }
  if (n !== tamanho) throw new Estragado("sai menos do que o índice diz");
  return saida;
}

/** O índice do zip: cada nome e a função que lê o conteúdo, até `max` bytes, e confirma o crc. Devolve null se o ficheiro nem zip é. */
export async function lerZip(f: Blob): Promise<Map<string, Leitor> | null> {
  if (f.size < 4 || new DataView(await f.slice(0, 4).arrayBuffer()).getUint32(0, true) !== 0x04034b50) return null;
  const b = new Uint8Array(await f.arrayBuffer());
  const v = new DataView(b.buffer);
  let fim = b.length - 22;
  while (fim >= 0 && fim > b.length - 65558 && v.getUint32(fim, true) !== 0x06054b50) fim--;
  if (fim < 0 || v.getUint32(fim, true) !== 0x06054b50) throw new Estragado("falta o fim do zip");
  const entradas = new Map<string, Leitor>();
  let total = 0;
  try {
    if (v.getUint16(fim + 10, true) > ENTRADAS) throw new Estragado("entradas a mais");
    let p = v.getUint32(fim + 16, true);
    for (let k = v.getUint16(fim + 10, true); k > 0; k--) {
      if (v.getUint32(p, true) !== 0x02014b50) throw new Estragado("índice ilegível");
      const marcas = v.getUint16(p + 8, true);
      const metodo = v.getUint16(p + 10, true);
      const crc = v.getUint32(p + 16, true);
      const dentro = v.getUint32(p + 20, true);
      const tamanho = v.getUint32(p + 24, true);
      const n = v.getUint16(p + 28, true);
      const local = v.getUint32(p + 42, true);
      const nome = new TextDecoder().decode(b.subarray(p + 46, p + 46 + n));
      p += 46 + n + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
      if (nome.endsWith("/")) continue;
      if (entradas.has(nome)) throw new Estragado("nome repetido");
      if (marcas & 1 || (metodo !== 0 && metodo !== 8)) throw new Estragado("entrada cifrada ou com outra compressão");
      // os JPEG quase não comprimem: um zip pequeno que promete muito é uma bomba. A folga é para o texto.
      if ((total += tamanho) > Math.min(TETO, b.length * 10 + 20 * 2 ** 20)) throw new Estragado("grande de mais");
      if (v.getUint32(local, true) !== 0x04034b50) throw new Estragado("entrada ilegível");
      const ini = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true);
      if (ini + dentro > b.length) throw new Estragado("entrada cortada");
      entradas.set(nome, async (max) => {
        if (tamanho > max || dentro > max + 1024) throw new Estragado("entrada grande de mais");
        const bruto = b.subarray(ini, ini + dentro);
        const x = metodo ? await descomprimir(bruto, tamanho) : bruto;
        if (x.length !== tamanho || crc32(x) !== crc) throw new Estragado("o crc não bate certo");
        return x;
      });
    }
  } catch (e) {
    throw e instanceof Estragado ? e : new Estragado("índice ilegível"); // leituras fora do ficheiro
  }
  return entradas;
}
