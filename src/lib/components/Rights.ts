// Whether a scan may be shown here, loaded from its archive.
import { webUrl } from "./urls.ts";

const OPEN = /^(cc0|cc[- ]by|pdm|public ?domain)/i;
type Source = { url?: string; kind?: string; rights?: string; access?: string };

export const mayShowScan = (sources: Source[]) =>
  sources.some(
    (s) =>
      s.kind === "scan" &&
      OPEN.test(s.rights ?? "") &&
      (s.access ?? "open") === "open" &&
      !/-nc|-nd/i.test(s.rights!),
  );

export const sourceLinks = (sources: Source[]) =>
  sources.filter((s) => webUrl(s.url));
