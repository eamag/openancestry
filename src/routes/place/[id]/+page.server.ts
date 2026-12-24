import { error, redirect } from "@sveltejs/kit";
import { countryName } from "#lib/components/text.ts";
import { placeUrl, webUrl } from "#lib/components/urls.ts";
import * as site from "#lib/server/site.ts";
import { guideSites } from "../../guides.server.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ params }) => {
  const [places, documents] = await Promise.all([
    site.places(),
    site.documents(),
  ]);
  const place = places.find((p) => p.id === params.id);
  if (!place) {
    const parish = await site.parishOf(params.id);
    if (parish) redirect(303, placeUrl(parish.name, parish.country));
    error(404, "No record names this place yet.");
  }
  const books = documents.filter(
    (d) =>
      site.placeOf(places, d.places[0])?.id === place.id ||
      d.places
        .slice(1)
        .some(
          (p) =>
            site.norm(p.name) === place.norm &&
            (p.country?.toUpperCase() ?? null) === place.country,
        ),
  );
  const surnames = await site.surnames(
    place.norm,
    place.country,
    books.map((d) => d.id),
  );
  const country = countryName(place.country);
  const sites = guideSites()
    .filter((s) => s.country === country)
    .map((s) => ({ ...s, url: webUrl(s.url) }));
  return { place, country, books, surnames, sites };
};
