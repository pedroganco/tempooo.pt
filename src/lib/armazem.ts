// A vida da pessoa, guardada só neste aparelho (IndexedDB). Nada daqui vai para a rede.
// "vidas" tem um registo por vida, com tudo menos as imagens; "imagens" tem os bytes de cada JPEG, com a chave [vida, id].
// Hoje só há uma vida por aparelho. O identificador existe para se poder ter várias sem converter o que já está guardado.
// Em memória as fotografias são URLs blob:, que não sobrevivem ao fecho da página; aqui trocam-se por ids.

type Enquadramento = { x: number; y: number; z: number };
type Marco = { d: number; nome: string; nota?: string; foto: string | null; cat: string | null; nasc?: boolean };
type Fotografia = { url: string; orig: string; k: Enquadramento };
export type Estado = {
  nasc: number;
  idade: number;
  vista: string;
  cats: { id: string; nome: string; icone?: string | null }[];
  seguinte: number;
  avisado: boolean;
  marcos: Marco[];
  soltas: Record<string, string[]>;
  escolhida: Record<string, string>;
  fotos: Fotografia[];
};
type Registo = Estado & { versao: 1; rev: number };
type Imagem = { bytes: ArrayBuffer; tipo: string };

const BASE = "tempooo";
const ids = new Map<string, string>(); // URL blob: -> id
let gravadas = new Set<string>(); // ids que estão mesmo na base
let vida: string | null = null; // identificador da vida aberta
let rev = 0; // última versão que este separador leu ou escreveu
let ligacao: Promise<IDBDatabase> | null = null;

const pedido = <T>(p: IDBRequest<T>) =>
  new Promise<T>((ok, mau) => {
    p.onsuccess = () => ok(p.result);
    p.onerror = () => mau(p.error);
  });
const fim = (t: IDBTransaction) =>
  new Promise<void>((ok, mau) => {
    t.oncomplete = () => ok();
    t.onabort = t.onerror = () => mau(t.error ?? new Error("transação cancelada"));
  });

function abrir() {
  return (ligacao ||= new Promise<IDBDatabase>((ok, mau) => {
    const p = indexedDB.open(BASE, 2);
    p.onupgradeneeded = () => {
      // A versão 1 só existiu umas horas em desenvolvimento, a 2026-12-16, e não se converte.
      for (const n of Array.from(p.result.objectStoreNames)) p.result.deleteObjectStore(n);
      p.result.createObjectStore("vidas");
      p.result.createObjectStore("imagens");
    };
    p.onsuccess = () => {
      const bd = p.result;
      bd.onversionchange = () => bd.close(); // outro separador está a apagar tudo
      bd.onclose = () => (ligacao = null);
      ok(bd);
    };
    p.onerror = () => mau(p.error);
  }).catch((e) => {
    ligacao = null;
    throw e;
  }));
}

/** Troca cada referência a uma fotografia (URL ou id) pelo que `f` devolver; as que faltam desaparecem. */
function trocar(e: Estado, f: (x: string) => string | undefined): Estado {
  const lista = (l: string[]) => l.map(f).filter((x): x is string => !!x);
  return {
    ...e,
    marcos: e.marcos.map((m) => ({ ...m, foto: (m.foto && f(m.foto)) || null })),
    soltas: Object.fromEntries(Object.entries(e.soltas).map(([a, l]) => [a, lista(l)])),
    escolhida: Object.fromEntries(
      Object.entries(e.escolhida).flatMap(([a, x]) => {
        const y = x === "" ? "" : f(x);
        return y === undefined ? [] : [[a, y]];
      }),
    ),
    fotos: e.fotos.flatMap((x) => {
      const url = f(x.url);
      return url ? [{ url, orig: f(x.orig) ?? url, k: x.k }] : [];
    }),
  };
}

const imagensDe = (v: string) => IDBKeyRange.bound([v], [v, []]); // um array é maior do que qualquer texto

/** O que está guardado, com as fotografias já em URLs blob:, ou null se este aparelho ainda não tem nada. */
export async function ler(): Promise<Estado | null> {
  const bd = await abrir();
  const t = bd.transaction(["vidas", "imagens"]);
  const [primeira] = await pedido(t.objectStore("vidas").getAllKeys(null, 1));
  if (primeira === undefined) return null;
  const v = String(primeira);
  const [registo, chaves, imagens] = await Promise.all([
    pedido<Registo>(t.objectStore("vidas").get(v)),
    pedido(t.objectStore("imagens").getAllKeys(imagensDe(v))),
    pedido<Imagem[]>(t.objectStore("imagens").getAll(imagensDe(v))),
  ]);
  vida = v;
  rev = registo.rev;
  const urls = new Map<string, string>();
  chaves.forEach((c, i) => {
    const id = (c as [string, string])[1];
    const url = URL.createObjectURL(new Blob([imagens[i].bytes], { type: imagens[i].tipo }));
    urls.set(id, url);
    ids.set(url, id);
  });
  gravadas = new Set(urls.keys());
  return trocar(registo, (id) => urls.get(id));
}

async function escrever(e: Estado) {
  const usados = new Set<string>();
  const novas = new Map<string, Imagem>();
  for (const url of new Set(e.fotos.flatMap((f) => [f.url, f.orig]))) {
    let id = ids.get(url);
    if (!id) ids.set(url, (id = idNovo()));
    usados.add(id);
    if (gravadas.has(id)) continue;
    const b = await (await fetch(url)).blob();
    novas.set(id, { bytes: await b.arrayBuffer(), tipo: b.type });
  }
  const bd = await abrir();
  const t = bd.transaction(["vidas", "imagens"], "readwrite");
  const acaba = fim(t);
  acaba.catch(() => {}); // o erro é tratado em baixo; isto evita um aviso se a leitura falhar primeiro
  const vidas = t.objectStore("vidas");
  const imagens = t.objectStore("imagens");
  const esta = vida ?? idNovo();
  const mudou = vida ? (await pedido<Registo | undefined>(vidas.get(vida)))?.rev !== rev : (await pedido(vidas.count())) > 0;
  if (mudou) {
    // Outro separador mudou a vida entretanto. Escrever por cima apagava-lhe marcos e fotografias.
    t.abort();
    location.reload();
    return;
  }
  for (const [id, i] of novas) imagens.put(i, [esta, id]);
  for (const id of gravadas) if (!usados.has(id)) imagens.delete([esta, id]);
  const r: Registo = { ...trocar(e, (u) => ids.get(u)), versao: 1, rev: rev + 1 };
  vidas.put(r, esta);
  await acaba;
  vida = esta;
  rev = r.rev;
  gravadas = usados;
}

// crypto.randomUUID só existe em HTTPS ou localhost; getRandomValues existe sempre.
const idNovo = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, "0")).join("");

let porGuardar: { obter: () => Estado; aviso: (ok: boolean) => void } | null = null;
let aGuardar: Promise<void> | null = null;

/** Guarda já. Mudanças que chegam a meio de uma gravação juntam-se todas na seguinte. */
export function guardar(obter: () => Estado, aviso: (ok: boolean) => void) {
  porGuardar = { obter, aviso };
  aGuardar ||= (async () => {
    await null; // junta as mudanças feitas no mesmo instante
    while (porGuardar) {
      const p = porGuardar;
      porGuardar = null;
      try {
        await escrever(p.obter());
        p.aviso(true);
      } catch (e) {
        console.error(e);
        p.aviso(false);
      }
    }
    aGuardar = null;
  })();
}

export async function apagarTudo() {
  porGuardar = null;
  await aGuardar;
  const bd = await abrir();
  const t = bd.transaction(["vidas", "imagens"], "readwrite");
  t.objectStore("vidas").clear();
  t.objectStore("imagens").clear();
  await fim(t);
  vida = null;
  rev = 0;
  gravadas = new Set();
  bd.close();
  ligacao = null;
  await new Promise<void>((ok) => {
    const p = indexedDB.deleteDatabase(BASE);
    p.onsuccess = p.onerror = p.onblocked = () => ok(); // já está vazia; a base em si é só arrumação
  });
}

// Ao voltar a um separador antigo, mostra o que o outro guardou.
if (typeof document !== "undefined")
  document.addEventListener("visibilitychange", async () => {
    if (document.hidden || !vida || aGuardar) return;
    try {
      const r = await pedido<Registo | undefined>((await abrir()).transaction("vidas").objectStore("vidas").get(vida));
      if (r?.rev !== rev && !aGuardar) location.reload();
    } catch {}
  });
