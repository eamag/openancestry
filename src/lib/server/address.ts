import { dev } from "$app/env";
import { env } from "cloudflare:workers";
import { PUBLIC_URL } from "../config.ts";

/** Where this copy of the site really runs. Agents send their keys to the address they are told, so it must never name another one. */
export const siteUrl = (): string =>
  env.SITE_URL ?? (dev ? "http://127.0.0.1:5173" : PUBLIC_URL);
