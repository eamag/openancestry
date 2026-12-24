// Prints new values for the two sign-in secrets. Store them with `cf workers secrets`, never in the repository.
import { randomBytes } from "node:crypto";
import { generateClientAssertionKey } from "@atcute/oauth-node-client";

console.log("BETTER_AUTH_SECRET", randomBytes(32).toString("base64url"));
console.log(
  "ATPROTO_KEY",
  JSON.stringify(
    await generateClientAssertionKey(
      `key-${new Date().toISOString().slice(0, 10)}`,
      "ES256",
    ),
  ),
);
