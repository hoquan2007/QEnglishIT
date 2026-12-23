import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const config = [
  ...nextVitals,
  ...nextTs,
  { ignores: [".next/**", "dist/**", ".vinext/**", ".cloudflare/**", "node_modules/**", "tools/**", ".agents/**", "content/**", "next-env.d.ts", "**/.cache/**", ".full-next-work/**", ".sw-next-work/**"] },
];
export default config;
