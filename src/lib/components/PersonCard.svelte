<script lang="ts">
  import { countryName, t } from "./text.ts";
  import { personUrl } from "./urls.ts";

  type Card = {
    id: string;
    name: string;
    latin?: string;
    born?: number;
    from?: number;
    to?: number;
    place: string;
    country: string | null;
    relatives: string[];
    records: number;
  };
  let { person, heading = "h3" }: { person: Card; heading?: string } = $props();
  const when = $derived(
    person.born
      ? t("search.born", { date: person.born })
      : person.from === person.to
        ? `${person.from ?? ""}`
        : `${person.from}–${person.to}`,
  );
</script>

<svelte:element this={heading} class="name"
  ><a href={personUrl(person.id)}>{person.name}</a></svelte:element
>
{#if person.latin}<div class="soft">{person.latin}</div>{/if}
<div>
  {[when, person.place, countryName(person.country)]
    .filter(Boolean)
    .join(" · ")}
</div>
{#if person.relatives.length}<div class="soft">
    {person.relatives.slice(0, 4).join(" · ")}
  </div>{/if}
{#if person.records > 1}<div class="soft">
    {t("people.records", { n: person.records })}
  </div>{/if}

<style>
  .name {
    margin: 0;
    font-size: var(--text-m, 1rem);
  }
</style>
