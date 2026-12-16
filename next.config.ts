import type { NextConfig } from "next";

// Nenhum dado da pessoa sai do browser: a CSP é a segunda barreira, depois de a telemetria do MediaPipe estar desligada
// na nossa cópia. 'wasm-unsafe-eval' é para o MediaPipe e a libheif; o Next precisa de scripts e estilos inline.
// O modo de desenvolvimento precisa ainda de eval e do websocket do recarregamento.
const dev = process.env.NODE_ENV !== "production";
const CSP = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${dev ? " 'unsafe-eval'" : ""}`,
  `connect-src 'self' blob:${dev ? " ws://127.0.0.1:* ws://localhost:*" : ""}`,
  "img-src 'self' data: blob:",
  "media-src 'self' blob:",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self'",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: CSP },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
