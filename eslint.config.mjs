import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  // Os motores vêm da maqueta, num estilo compacto que se mantém.
  { files: ["src/motor/*.js", "marca/*.js"], rules: { "@typescript-eslint/no-unused-expressions": "off" } },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "public/terceiros/**"]),
]);
