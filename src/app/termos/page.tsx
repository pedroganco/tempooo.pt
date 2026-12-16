import type { Metadata } from "next";
import { PaginaLegal } from "@/components/PaginaLegal";

export const metadata: Metadata = { title: "Termos · tempooo", description: "Os termos de utilização do tempooo.", alternates: { canonical: "/termos" } };

export default function Pagina() {
  return <PaginaLegal nome="termos" />;
}
