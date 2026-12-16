import type { Metadata } from "next";
import { PaginaLegal } from "@/components/PaginaLegal";

export const metadata: Metadata = { title: "Licenças · tempooo", description: "O software, a letra e a informação de terceiros que o tempooo usa.", alternates: { canonical: "/licencas" } };

export default function Pagina() {
  return <PaginaLegal nome="licencas" />;
}
