import { textFile } from "../../lib/server/guides.ts";

export const GET = () => textFile("docs/api.md");
