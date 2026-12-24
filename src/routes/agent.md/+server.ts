import { textFile } from "../../lib/server/guides.ts";

export const GET = () => textFile("skill/SKILL.md");
