import { sveltekit } from "@sveltejs/kit/vite";
import adapter from "@sveltejs/adapter-cloudflare";
import { defineConfig } from "vite";

// SvelteKit 3 is configured here; svelte.config.js is no longer read.
export default defineConfig({
  plugins: [
    // Forged forms are stopped in src/hooks.server.ts, which lets connectors fetch their tokens.
    sveltekit({ adapter: adapter(), csrf: { trustedOrigins: ["*"] } }),
  ],
  server: { host: "127.0.0.1" },
  // maplibre-gl and world-atlas/countries-50m.json are dynamically imported in Map.svelte.
  build: { chunkSizeWarningLimit: 1100 },
});
