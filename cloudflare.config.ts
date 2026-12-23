import { bindings, defineConfig, defineWorker } from "cf/config";
import { createWorkersResponseStoreSelfContainedConfig } from "@vinext/cloudflare/cache/config";

const cache = await createWorkersResponseStoreSelfContainedConfig({
  worker: "qenglishit",
  bucket: "qenglishit-response-store-cache-bodies",
});

export default defineConfig({
  accountId: "21e3a49deea2f5ce38b51c6c8365e990",
  worker: defineWorker({
    ...cache,
    name: "qenglishit",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-17",
    compatibilityFlags: ["nodejs_compat"],
    domains: ["english.hnwuan.io.vn"],
    workersDev: false,
    previewUrls: false,
    observability: { enabled: true, redactQueryString: true },
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      // Existing files are served directly; anything else reaches the Worker, whose 404 is not cached.
      // Do not add "!/_next/static/*": a file missing during a deployment would then be answered as a 404
      // with the one-year Cache-Control of public/_headers, and browsers would keep the broken page.
      runWorkerFirst: ["/vinext-client-entry-manifest.json"],
    },
    env: {
      ...cache.env,
      ASSETS: bindings.assets(),
      DB: bindings.d1({ name: "qenglishit" }),
      MEDIA: bindings.r2({ name: "qenglishit-media" }),
      RECORDINGS: bindings.r2({ name: "qenglishit-recordings" }),
      // The sender must match SENDER in src/lib/auth/email.ts.
      EMAIL: bindings.sendEmail({ allowedSenderAddresses: ["no-reply@hnwuan.io.vn"] }),
      ANTHROPIC_API_KEY: bindings.secret(),
      GOOGLE_CLIENT_ID: bindings.secret(),
      GOOGLE_CLIENT_SECRET: bindings.secret(),
    },
  }),
});
