import { textFile } from "../../../lib/server/guides.ts";
import type { RequestHandler } from "./$types";

export const GET: RequestHandler = ({ params }) =>
  textFile(`lexicons/org/openancestry/${params.name}`);
