import type { Metadata } from "next";
import "@/desenho/tokens.css";
import "@/desenho/componentes.css";
import "@/desenho/pagina.css";
import icone from "../../marca/icone.svg";
import cartao from "../../marca/og.png";

const CARTAO = { url: cartao.src, width: cartao.width, height: cartao.height, alt: "A tua vida, em pontos. Quando nasceste?" };

export const metadata: Metadata = {
  title: "tempooo",
  description: "Diz quando nasceste e vê a tua vida em pontos, com os teus marcos, as tuas fotografias e a tua cara a mudar com os anos.",
  icons: { icon: { url: icone.src, type: "image/svg+xml" } },
  metadataBase: new URL("https://tempooo.pt"),
  alternates: { canonical: "/" },
  openGraph: { type: "website", locale: "pt_PT", siteName: "tempooo", title: "tempooo", description: "Diz quando nasceste e vê a tua vida em pontos.", images: [CARTAO] },
  twitter: { card: "summary_large_image", images: [CARTAO] },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  // data-fase comanda o que se vê: nada, entrada, conta ou pronta. Muda em src/motor/pontos.js.
  return (
    <html lang="pt-PT" data-fase="nada">
      <body>{children}</body>
    </html>
  );
}
