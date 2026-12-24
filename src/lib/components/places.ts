// The name to show for a place. Also used by the server.
type Named = { name: string; wikidata?: string };

const LATIN = /^[\p{Script=Latin}\p{M}\p{N}\p{P}\p{Zs}]+$/u;

/**
 * "Gross-Liebental (Грос-Лібенталь)": a further name in Latin script with the same Wikidata number goes first.
 * `others` are the places of the documents.
 */
export function latinName(
  name: string,
  wikidata: string | null | undefined,
  others: Named[],
): string {
  if (LATIN.test(name) || !wikidata) return name;
  const latin = others.find(
    (p) => p.wikidata === wikidata && LATIN.test(p.name),
  );
  return latin ? `${latin.name} (${name})` : name;
}
