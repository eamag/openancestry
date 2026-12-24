// The Worker. Read by the SvelteKit adapter and by `cf`. The adapter sets the entrypoint.
import { bindings, defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "openancestry",
    domains: ["openancestry.org"],
    workersDev: false,
    compatibilityDate: "2026-12-01",
    compatibilityFlags: ["nodejs_compat", "global_fetch_strictly_public"],
    env: {
      DB: bindings.d1({
        name: "openancestry",
        id: "1e8c3b9a-6b01-4083-aa5e-dbb9e99fef59",
      }),
      // For the project's own imports.
      OG_TOKEN: bindings.secret(),
      // Signs cookies and encrypts tokens. Changing it signs everybody out.
      BETTER_AUTH_SECRET: bindings.secret(),
      // This site's private key as an AT Protocol client: bun scripts/keys.ts
      ATPROTO_KEY: bindings.secret(),
      // Only for trying things on this computer: another port, and a test network in place of the real one.
      ...Object.fromEntries(
        ["SITE_URL", "PLC_URL", "PDS_URL"].flatMap((k) =>
          process.env[k] ? [[k, bindings.text(process.env[k])]] : [],
        ),
      ),
    },
  },
});
