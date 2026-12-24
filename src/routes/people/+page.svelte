<script lang="ts">
  import Seo from "#lib/components/Seo.svelte";
  import PeopleSearch from "#lib/components/PeopleSearch.svelte";
  import PersonCard from "#lib/components/PersonCard.svelte";
  import { countryName, t } from "#lib/components/text.ts";
  let { data } = $props();

  const link = (change: {
    letter?: string;
    country?: string;
    offset?: number;
  }) => {
    const q = new URLSearchParams();
    const all = { letter: data.letter, country: data.country, ...change };
    for (const [key, value] of Object.entries(all))
      if (value) q.set(key, String(value));
    return `/people${q.size ? `?${q}` : ""}`;
  };

  const title = $derived(
    [
      data.letter
        ? t("seo.peopleLetter", { letter: data.letter.toUpperCase() })
        : t("seo.people"),
      countryName(data.country),
    ]
      .filter(Boolean)
      .join(", "),
  );
</script>

<Seo
  {title}
  description={t("seo.peopleAbout")}
  path={link({ offset: Number(data.offset) || 0 })}
/>

<h1>{t("nav.people")}</h1>
<PeopleSearch />

<nav class="pick" aria-label={t("people.letters")}>
  <a href={link({ letter: "" })} aria-current={data.letter ? undefined : "true"}
    >{t("people.all")}</a
  >
  {#each data.letters as letter (letter)}
    <a
      href={link({ letter })}
      aria-current={data.letter === letter ? "true" : undefined}
      >{letter.toUpperCase()}</a
    >
  {/each}
</nav>
<nav class="pick" aria-label={t("people.countries")}>
  <a
    href={link({ country: "" })}
    aria-current={data.country ? undefined : "true"}>{t("people.everywhere")}</a
  >
  {#each data.countries as country (country)}
    <a
      href={link({ country })}
      aria-current={data.country === country ? "true" : undefined}
      >{countryName(country)}</a
    >
  {/each}
</nav>

{#each data.families as f (f.family)}
  <section>
    <h2>{f.family || t("people.noFamily")}</h2>
    <ul>
      {#each f.members as person (person.id)}<li>
          <PersonCard {person} />
        </li>{/each}
    </ul>
    {#if f.more}<p>
        <a
          href="/search?{new URLSearchParams({
            name: f.family,
            country: data.country,
          })}">{t("people.more")}</a
        >
      </p>{/if}
  </section>
{:else}
  <p class="empty">{t("search.noPeople")}</p>
{/each}
{#if data.nextOffset}<p>
    <a href={link({ offset: data.nextOffset })}>{t("people.next")}</a>
  </p>{/if}

<style>
  .pick {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1) var(--space-2);
    margin-top: var(--space-3);
  }
  .pick a {
    padding: 0 var(--space-1);
  }
  .pick a[aria-current] {
    font-weight: bold;
    text-decoration: none;
  }
  section {
    border-top: 2px solid var(--rule);
    margin-top: var(--space-3);
  }
  h2 {
    text-transform: capitalize;
    margin: var(--space-2) 0;
  }
  ul {
    list-style: none;
    padding: 0;
    margin: 0;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(17rem, 1fr));
    gap: var(--space-3) var(--space-4);
  }
</style>
