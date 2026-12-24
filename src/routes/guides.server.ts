// The "Sites" table of every country guide, read at build time.
const files = import.meta.glob("../../skill/guides/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

export type Site = {
  country: string;
  name: string;
  url: string;
  use: string;
  terms: string;
};

const cells = (line: string) =>
  line
    .split("|")
    .slice(1, -1)
    .map((c) => c.trim().replace(/[`*]/g, ""));

export function guideSites(): Site[] {
  const out: Site[] = [];
  for (const [path, text] of Object.entries(files)) {
    // The file is named after the country: sweden.md, united-states.md.
    const file = path.split("/").at(-1)!.replace(".md", "");
    const country = ["us", "usa"].includes(file)
      ? "United States"
      : file
          .split("-")
          .map((w) => w[0]!.toUpperCase() + w.slice(1))
          .join(" ");
    const table = text.split(/^##\s+/m).find((s) => s.startsWith("Sites"));
    if (!table) continue;
    for (const line of table
      .split("\n")
      .filter((l) => l.startsWith("|"))
      .slice(2)) {
      const [name = "", use = "", terms = ""] = cells(line);
      const host = name.split(/[\s,(]/)[0]!;
      out.push({
        country,
        name,
        url: /^[\w.-]+\.[a-z]{2,}(\/|$)/i.test(host) ? `https://${host}` : "",
        use,
        terms,
      });
    }
  }
  return out.sort((a, b) => a.country.localeCompare(b.country));
}
