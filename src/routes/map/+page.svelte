<script lang="ts">
  import Seo from "#lib/components/Seo.svelte";
  import { onMount } from "svelte";
  import Map from "#lib/components/Map.svelte";
  import { count, countryName, t } from "#lib/components/text.ts";
  import { placeUrl } from "#lib/components/urls.ts";
  let { data } = $props();

  // The list of places is open without JavaScript, when there is no map.
  let js = $state(false);
  onMount(() => void (js = true));
</script>

<Seo title={t("seo.map")} description={t("seo.mapAbout")} />

<h1>{t("map.title")}</h1>
{#if js}<Map points={data.points} />{/if}
<noscript><p class="pad">{t("map.noscript")}</p></noscript>

<div class="pad">
  <h2>{t("home.places")}</h2>
  <ul class="places">
    {#each data.points as place (place.id)}
      <li>
        <a href={placeUrl(place.name, place.country)}>{place.label}</a>
        <span class="soft">
          {[
            countryName(place.country),
            place.entries && count("count.entries", place.entries),
            place.documents && count("count.documents", place.documents),
          ]
            .filter(Boolean)
            .join(", ")}
        </span>
      </li>
    {:else}
      <li>{t("home.empty")}</li>
    {/each}
  </ul>
</div>

<style>
  h1 {
    font-size: var(--text-xl);
    margin: 0;
    padding: var(--space-3) var(--space-4);
  }
  .pad {
    max-width: 60rem;
    margin: 0 auto;
    padding: var(--space-3) var(--space-4) 0;
  }
  .places {
    columns: 18rem;
    padding-left: 1.2rem;
  }
</style>
