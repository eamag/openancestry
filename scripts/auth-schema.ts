// Prints the tables Better Auth needs. Use it after updating the library: compare with migrations/, and add what is new.
import { Database } from "bun:sqlite";
import { getMigrations } from "better-auth/db/migration";
import { authOptions } from "../src/lib/server/auth/options.ts";

const options = authOptions({
  db: new Database(":memory:") as never,
  site: "http://127.0.0.1:5173",
  secret: "only-for-printing-the-tables-0000",
  local: {},
});
console.log(await (await getMigrations(options)).compileMigrations());
