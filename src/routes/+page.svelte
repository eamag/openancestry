<script lang="ts">
  import Seo from "#lib/components/Seo.svelte";
  import FanChart from "#lib/components/FanChart.svelte";
  import PeopleSearch from "#lib/components/PeopleSearch.svelte";
  import Prompt from "#lib/components/Prompt.svelte";
  import { count, t } from "#lib/components/text.ts";
  import { agentPrompt, personUrl, runUrl } from "#lib/components/urls.ts";
  import { PUBLIC_NAME, PUBLIC_URL } from "#lib/config.ts";
  let { data } = $props();
</script>

<Seo
  title="{PUBLIC_NAME}: {t('seo.home')}"
  description={t("seo.homeAbout", { countries: data.totals.countries })}
  facts={{
    "@type": "WebSite",
    name: PUBLIC_NAME,
    url: PUBLIC_URL,
    description: t("home.about"),
  }}
/>

<div class="first">
  <div>
    <h1>{t("home.title")}</h1>
    <p>{t("home.lead")}</p>
    <ul class="points">
      <li>{t("home.point1")}</li>
      <li>{t("home.point2")}</li>
      <li>{t("home.point3")}</li>
    </ul>
    <h2>{t("home.stop")}</h2>
    <Prompt label={t("home.line")} text={agentPrompt(t("prompt.everything"))} />
    <p class="soft">
      {t("home.atprotoNote")} <a href="#open">{t("open.title")}</a>
    </p>
    <h2>{t("home.look")}</h2>
    <PeopleSearch />
    <p class="soft">
      {t("home.totals", {
        names: data.totals.names.toLocaleString("en"),
        countries: data.totals.countries,
      })}
      <a href="/people">{t("home.browse")}</a>
    </p>
  </div>
  {#if data.tree}
    <figure>
      <FanChart
        person={data.tree}
        href={(x) => personUrl(x.id)}
        prompt={(child) =>
          agentPrompt(t("prompt.search", { what: child.name }))}
      />
      <figcaption class="soft">
        <a href={personUrl(data.tree.id)}>{data.tree.name}</a>: {t(
          "home.circle",
        )}
      </figcaption>
    </figure>
  {/if}
</div>

<section aria-labelledby="open">
  <h2 id="open">{t("open.title")}</h2>
  <p>{t("open.about")}</p>
  <ul class="open">
    <li>
      <h3>{t("open.accountTitle")}</h3>
      <p>{t("open.account")}</p>
      <a href="https://atproto.com" rel="external noreferrer">AT Protocol</a> ·
      <a href="https://bsky.app" rel="external noreferrer">Bluesky</a> ·
      <a href="/records.md" data-sveltekit-reload>{t("open.lexicons")}</a>
    </li>
    <li>
      <h3>{t("open.archiveTitle")}</h3>
      <p>{t("open.archive")}</p>
      <a href="https://archive.org" rel="external noreferrer"
        >Internet Archive</a
      >
    </li>
    <li>
      <h3>{t("open.licenceTitle")}</h3>
      <p>{t("open.licence")}</p>
      <a
        href="https://creativecommons.org/licenses/by-sa/4.0/"
        rel="external noreferrer">CC BY-SA 4.0</a
      >
      · <a href="/download">{t("nav.download")}</a>
    </li>
  </ul>
</section>

<section aria-labelledby="added">
  <h2 id="added">{t("home.added")}</h2>
  <ul class="rows">
    {#each data.runs as run (run.session)}
      <li>
        <a href={runUrl(run.session)}
          >{run.places.length
            ? run.places.join("; ")
            : t("home.documentsOnly")}</a
        >
        {#if run.morePlaces}<span class="soft"
            >{t("home.more", { n: run.morePlaces })}</span
          >{/if}
        <div class="soft">
          {[
            run.entries
              ? count("count.entries", run.entries)
              : count("count.records", run.records),
            run.person ? t("home.from", { who: run.person }) : "",
            run.by.length ? t("home.by", { who: run.by.join(", ") }) : "",
            run.copiedFrom.length
              ? t("home.copied", { who: run.copiedFrom.join(", ") })
              : "",
            `${run.added.slice(0, 16).replace("T", " ")} UTC`,
          ]
            .filter(Boolean)
            .join(" · ")}
          {#if run.author}
            · <a
              href="https://pdsls.dev/at/{encodeURIComponent(run.author)}"
              rel="external noreferrer">{t("home.repo")}</a
            >
          {/if}
        </div>
      </li>
    {:else}
      <li class="empty">{t("home.noRuns")}</li>
    {/each}
  </ul>
</section>

<style>
  .first {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: var(--space-4);
    align-items: center;
  }
  .first h1 {
    margin-top: var(--space-4);
  }
  .first h2 {
    font-size: var(--text-l);
    margin: var(--space-4) 0 var(--space-2);
  }
  .points {
    padding-left: 1.2rem;
  }
  figure {
    margin: 0;
    text-align: center;
  }
  /* The switch for more generations is for the person page. */
  figure :global(label) {
    display: none !important;
  }
  .open {
    list-style: none;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr));
    gap: var(--space-3);
  }
  .open li {
    background: var(--paper-raised);
    border: 1px solid var(--rule);
    border-top: 4px solid var(--line-green);
    border-radius: var(--radius);
    padding: var(--space-3);
  }
  .open li:nth-child(2) {
    border-top-color: var(--line-blue);
  }
  .open li:nth-child(3) {
    border-top-color: var(--line-tan);
  }
  .open h3 {
    margin: 0;
  }
  .open p {
    margin: var(--space-2) 0;
  }
  @media (max-width: 800px) {
    .first {
      display: block;
    }
  }
</style>
