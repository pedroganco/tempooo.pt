// Corre depois do build: põe em cada página uma CSP que só deixa correr os scripts inline que o próprio build escreveu, pelo hash.
// Soma-se à do cabeçalho (next.config.ts), que não os pode conhecer e por isso tem 'unsafe-inline'. Vale a mais apertada das duas.
import { createHash } from "node:crypto";
import { existsSync, globSync, readFileSync, writeFileSync } from "node:fs";

const paginas = [".next/server", ".next/standalone/.next/server"].filter((p) => existsSync(p)).flatMap((p) => globSync(`${p}/**/*.html`));
if (!paginas.some((p) => p.endsWith("app/index.html"))) throw new Error("csp: não encontrei a página inicial no build");
for (const p of paginas) {
  const html = readFileSync(p, "utf8");
  if (html.includes("http-equiv=\"Content-Security-Policy\"")) throw new Error(`csp: ${p} já tem uma CSP`);
  const inline = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)].filter(([, a]) => !/\ssrc=/.test(a)).map(([, , s]) => s);
  const hashes = [...new Set(inline.map((s) => `'sha256-${createHash("sha256").update(s).digest("base64")}'`))];
  const meta = `<meta http-equiv="Content-Security-Policy" content="script-src 'self' 'wasm-unsafe-eval' ${hashes.join(" ")}"/>`;
  const novo = html.replace(/<head\b[^>]*>/, (h) => h + meta);
  if (novo === html) throw new Error(`csp: ${p} não tem <head>`);
  writeFileSync(p, novo);
}
console.log(`csp: ${paginas.length} páginas`);
