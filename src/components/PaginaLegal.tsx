import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { ReactNode } from "react";
import { LEGAIS } from "@/lib/legais";
import { LOGOTIPO } from "../../marca/logotipo.js";

// Os textos legais vivem em legal/*.md. Isto lê só o Markdown que eles usam, ao construir o site.

function linha(t: string): ReactNode[] {
  return t.split(/(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)\s]+\))/).map((p, i) => {
    if (p.startsWith("**")) return <strong key={i}>{p.slice(2, -2)}</strong>;
    if (p.startsWith("`")) return <code key={i}>{p.slice(1, -1)}</code>;
    const l = p.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (l) return <a key={i} href={l[2]}>{l[1]}</a>;
    return p.split(/(ola@tempooo\.pt)/).map((q, j) => (q === "ola@tempooo.pt" ? <a key={`${i}-${j}`} href={`mailto:${q}`}>{q}</a> : q));
  });
}

function bloco(b: string, i: number): ReactNode {
  const ls = b.split("\n");
  if (b.startsWith("# ")) return <h1 key={i}>{b.slice(2)}</h1>;
  if (b.startsWith("## ")) return <h2 key={i}>{b.slice(3)}</h2>;
  if (b.startsWith("- ")) return <ul key={i}>{ls.map((l, j) => <li key={j}>{linha(l.slice(2))}</li>)}</ul>;
  if (b.startsWith("> ")) return <blockquote key={i}>{b.replace(/^> ?/gm, "").split("\n\n").map((p, j) => <p key={j}>{p}</p>)}</blockquote>;
  if (b.startsWith("|")) {
    const [cabeca, , ...resto] = ls.map((l) => l.split("|").slice(1, -1).map((c) => c.trim()));
    return (
      <div key={i} className="tabela" tabIndex={0} role="region" aria-label="Tabela">
        <table>
          <thead><tr>{cabeca.map((c, j) => <th key={j} scope="col">{c}</th>)}</tr></thead>
          <tbody>{resto.map((r, j) => <tr key={j}>{r.map((c, k) => <td key={k}>{linha(c)}</td>)}</tr>)}</tbody>
        </table>
      </div>
    );
  }
  return <p key={i}>{linha(b)}</p>;
}

export function PaginaLegal({ nome }: { nome: "privacidade" | "termos" | "licencas" }) {
  const texto = readFileSync(join(process.cwd(), "legal", `${nome}.md`), "utf8").trim();
  return (
    <div className="legal">
      {/* ligação normal, e não do Next: a aplicação arranca com a página */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a className="inicio" href="/"><span className="marca" role="img" aria-label="tempooo" dangerouslySetInnerHTML={{ __html: LOGOTIPO }} /></a>
      <article>{texto.split("\n\n").map(bloco)}</article>
      <nav aria-label="Informação legal">{LEGAIS.map((l) => <a key={l.href} href={l.href}>{l.nome}</a>)}</nav>
    </div>
  );
}
