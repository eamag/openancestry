<script lang="ts">
  import Seo from "#lib/components/Seo.svelte";
  import Comments from "#lib/components/Comments.svelte";
  import History from "#lib/components/History.svelte";
  import Prompt from "#lib/components/Prompt.svelte";
  import { count, countryName, t, word, years } from "#lib/components/text.ts";
  import {
    agentPrompt,
    documentUrl,
    pageUrl,
    placeUrl,
    webUrl,
  } from "#lib/components/urls.ts";
  let { data } = $props();

  const d = $derived(data.doc);
  const read = $derived(
    new Set<number>(
      String(d.pagesRead || "")
        .split(",")
        .filter(Boolean)
        .flatMap((range) => {
          const [a, b = a] = range.split("-").map(Number);
          return Array.from({ length: b! - a! + 1 }, (_, i) => a! + i);
        }),
    ),
  );
  const strip = $derived(
    d.pages
      ? Array.from({ length: Math.min(d.pages, 3000) }, (_, i) => i + 1)
      : [...read].filter((p) => p > 0),
  );
  const readOfStrip = $derived([...read].filter((p) => p > 0).length);
</script>

<Seo
  title={d.title}
  description={[
    d.title,
    years(d.yearFrom, d.yearTo),
    d.places?.[0] &&
      [d.places[0].name, countryName(d.places[0].country)]
        .filter(Boolean)
        .join(", "),
    d.entries && count("count.entries", d.entries),
    d.archive,
    d.reference,
  ]
    .filter(Boolean)
    .join(" · ")}
  path={documentUrl(d.id)}
/>

<p class="soft">
  {t("doc.kind", { kind: word("kind", d.kind ?? "document") })}
</p>
<h1>{d.title}</h1>

<dl>
  <dt>{t("doc.archive")}</dt>
  <dd>{d.archive}</dd>
  <dt>{t("doc.reference")}</dt>
  <dd>{d.reference}</dd>
  {#if d.aliases?.length}
    <dt>{t("doc.aliases")}</dt>
    <dd>{d.aliases.join(", ")}</dd>
  {/if}
  {#if d.yearFrom || d.yearTo}
    <dt>{t("doc.years")}</dt>
    <dd>{years(d.yearFrom, d.yearTo)}</dd>
  {/if}
  {#if d.places?.length}
    <dt>{t("doc.places")}</dt>
    <dd>
      {#each d.places as p, i (i)}
        {#if i};
        {/if}{#if i}{p.name}{:else}<a href={placeUrl(p.name, p.country)}
            >{p.name}</a
          >{/if}{p.country ? `, ${countryName(p.country)}` : ""}
      {/each}
    </dd>
  {/if}
  <dt>{t("doc.links")}</dt>
  <dd>
    <ul>
      {#each d.sources as s, i (i)}
        <li>
          {#if webUrl(s.url)}
            <a href={webUrl(s.url)} rel="external noreferrer"
              >{word("source", s.kind ?? "link")}</a
            >
          {:else}
            {s.where ?? s.url}
          {/if}
          <span class="soft">
            {t("doc.rights", {
              rights: word("rights", s.rights ?? "unknown"),
            })}{s.access ? `, ${word("access", s.access)}` : ""}
          </span>
        </li>
      {/each}
    </ul>
  </dd>
</dl>

<section aria-labelledby="pages">
  <h2 id="pages">{t("doc.pages")}</h2>
  {#if data.copied}<p>{t("page.copied", { who: data.copied })}</p>{/if}
  {#if d.pages && !data.copied}
    <p>
      {t("doc.readOf", { read: readOfStrip, pages: d.pages })}{d.entries
        ? `, ${count("count.entries", d.entries)}`
        : ""}
    </p>
  {:else if d.entries}
    <p>{count("count.entries", d.entries)}. {t("doc.total")}</p>
  {/if}
  {#if read.has(0)}
    <p><a href={pageUrl(d.id, 0)}>{t("doc.index")}</a></p>
  {/if}
  {#if strip.length}
    <p class="soft">{t("doc.key")}</p>
    <ol class="strip">
      {#each strip as p (p)}
        <li>
          {#if read.has(p)}
            <a
              class="read"
              href={pageUrl(d.id, p)}
              aria-label={t("doc.pageRead", { page: p })}>{p}</a
            >
          {:else}
            <a
              href={pageUrl(d.id, p)}
              rel="nofollow"
              aria-label={t("doc.pageUnread", { page: p })}>{p}</a
            >
          {/if}
        </li>
      {/each}
    </ol>
  {:else if !read.has(0)}
    <p class="empty">{t("doc.nothingRead")}</p>
  {/if}
  {#if !d.entries || (d.pages && readOfStrip < d.pages)}
    <Prompt
      label={t("copy.agent")}
      text={agentPrompt(t("prompt.readDocument", { id: d.id, title: d.title }))}
    />
  {/if}
</section>

<History items={d.history} />
<Comments items={d.comments} />

<style>
  h1 {
    font-size: var(--text-xl);
  }
  dl {
    display: grid;
    grid-template-columns: max-content 1fr;
    gap: var(--space-1) var(--space-3);
  }
  dt {
    color: var(--ink-soft);
  }
  dd {
    margin: 0;
    overflow-wrap: anywhere;
  }
  dd ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .strip {
    display: flex;
    flex-wrap: wrap;
    gap: 3px;
    list-style: none;
    padding: 0;
    max-height: 18rem;
    overflow-y: auto;
  }
  .strip a {
    display: block;
    min-width: 2.6rem;
    text-align: center;
    font-size: var(--text-s);
    border: 1px dashed var(--rule);
    border-radius: var(--radius);
    color: var(--ink-soft);
    text-decoration: none;
  }
  .strip a.read {
    background: var(--line-green);
    border: 1px solid var(--ink-soft);
    color: var(--ink);
    font-weight: 700;
    text-decoration: underline;
  }
</style>
