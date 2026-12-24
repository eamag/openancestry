/// <reference types="vite/client" />
// Only the Cloudflare types the server uses. All of them as globals would clash with the browser's.
import type { D1Database as Database } from "@cloudflare/workers-types";

declare global {
  type D1Database = Database;
  namespace Cloudflare {
    interface Env {
      DB: D1Database;
      OG_TOKEN?: string;
      BETTER_AUTH_SECRET?: string;
      ATPROTO_KEY?: string;
      SITE_URL?: string;
      PLC_URL?: string;
      PDS_URL?: string;
    }
  }
}
