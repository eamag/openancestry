import { siteUrl } from "./address.ts";

// Texts for agents, bundled at build time. Paths start at the project folder.
const files = {
  ...import.meta.glob("../../../skill/**/*.md", {
    query: "?raw",
    import: "default",
    eager: true,
  }),
  ...import.meta.glob("../../../docs/{api,records}.md", {
    query: "?raw",
    import: "default",
    eager: true,
  }),
  ...import.meta.glob("../../../lexicons/org/openancestry/*.json", {
    query: "?raw",
    import: "default",
    eager: true,
  }),
} as Record<string, string>;

const guides = Object.keys(files)
  .flatMap((f) => f.match(/\/skill\/guides\/([a-z-]+)\.md$/)?.[1] ?? [])
  .sort();
const regions = new Intl.DisplayNames("en", { type: "region" });

/** Address of the guide for a two-letter country code, if there is one. */
export function guideFor(country?: string): string | undefined {
  if (!country || !/^[A-Z]{2}$/.test(country)) return undefined;
  const name =
    country === "US"
      ? "usa"
      : regions.of(country)?.toLowerCase().replaceAll(" ", "-");
  return name && guides.includes(name)
    ? `${siteUrl()}/guides/${name}.md`
    : undefined;
}

export function textFile(path: string): Response {
  const file = files[`../../../${path}`];
  if (file === undefined)
    return new Response(`Not found. Country guides: ${guides.join(", ")}.\n`, {
      status: 404,
    });
  const type = path.endsWith(".json") ? "application/json" : "text/markdown";
  return new Response(file.replaceAll("https://openancestry.org", siteUrl()), {
    headers: { "content-type": `${type}; charset=utf-8` },
  });
}
