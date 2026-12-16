import type { Metadata } from "next";
import { PaginaLegal } from "@/components/PaginaLegal";

export const metadata: Metadata = { title: "Privacidade · tempooo", description: "O que o tempooo guarda, onde fica e quem vê.", alternates: { canonical: "/privacidade" } };

export default function Pagina() {
  return <PaginaLegal nome="privacidade" />;
}
