<script lang="ts">
  import Seo from "#lib/components/Seo.svelte";
  import Prompt from "#lib/components/Prompt.svelte";
  import { count, t, word, years } from "#lib/components/text.ts";
  import {
    agentPrompt,
    documentUrl,
    placeUrl,
    webUrl,
  } from "#lib/components/urls.ts";
  let { data } = $props();

  const KINDS = [
    "birth",
    "baptism",
    "marriage",
    "death",
    "burial",
    "census",
    "household",
    "migration",
  ];
  const MAIN = ["birth", "marriage", "death", "census", "migration"];
  const GROUP: Record<string, string> = {
    baptism: "birth",
    burial: "death",
    household: "census",
    passenger: "migration",
    emigration: "migration",
  };

  type Book = (typeof data.books)[number];
  const state = (b: Book) =>
    b.read === 0 ? "unread" : b.pages && b.read >= b.pages ? "read" : "partly";
  const rows = $derived.by(() => {
    const byKind: Record<string, Book[]> = Object.fromEntries(
      MAIN.map((k) => [k, []]),
    );
    for (const book of data.books) {
      const kinds = new Set(
        book.kinds.map((k) => GROUP[k] ?? (KINDS.includes(k) ? k : "other")),
      );
      for (const kind of kinds.size ? kinds : ["other"])
        (byKind[kind] ??= []).push(book);
    }
    return Object.entries(byKind);
  });
  const dated = $derived(
    data.books
      .flatMap((b) => [b.from, b.to])
      .filter((y): y is number => y !== null),
  );
  const first = $derived(
    dated.length ? Math.floor(Math.min(...dated) / 10) * 10 : 0,
  );
  const last = $derived(
    dated.length ? Math.ceil((Math.max(...dated) + 1) / 10) * 10 : 0,
  );
  const left = (y: number) => ((y - first) / (last - first)) * 100;
  const toRead = $derived(data.books.filter((b) => state(b) !== "read"));
  const where = $derived(
    [data.place.label, data.country].filter(Boolean).join(", "),
  );
</script>

<Seo
  title={t("seo.place", { place: where })}
  description={t("seo.placeAbout", {
    place: where,
    entries: count("count.entries", data.place.entries),
    documents: count("count.documents", data.books.length),
    surnames: data.surnames
      .slice(0, 6)
      .map((s) => s.surname)
      .join(", "),
  }).replace(/ [^.]*: \.$/, "")}
  path={placeUrl(data.place.name, data.place.country)}
/>

<p class="soft">{data.country}</p>
<h1>{data.place.label}</h1>
<p>
  {count("count.entries", data.place.entries)}, {count(
    "count.documents",
    data.books.length,
  )}
</p>

<section aria-labelledby="books">
  <h2 id="books">{t("place.books")}</h2>
  {#if data.books.length}
    <ul class="legend" aria-label={t("place.key")}>
      {#each ["read", "partly", "unread"] as s (s)}<li>
          <span class="swatch {s}"></span>{t(
            `book.${s as "read" | "partly" | "unread"}`,
          )}
        </li>{/each}
    </ul>
    {#each rows as [kind, books] (kind)}
      <h3>{word("records", kind)}</h3>
      {#if books.length}
        <ul class="timeline">
          {#each books as b (b.id)}
            <li>
              <a href={documentUrl(b.id)}>{b.title}</a>
              <span class="soft"
                >{years(b.from, b.to)} · {b.copied
                  ? t("page.copiedShort", { who: b.copied })
                  : t(`book.${state(b)}`)}{!b.copied && b.pages && b.read
                  ? `, ${t("doc.readOf", { read: b.read, pages: b.pages })}`
                  : ""}</span
              >
              {#if b.from !== null && b.to !== null}
                <span class="track" aria-hidden="true">
                  <span
                    class="bar {state(b)}"
                    style:left="{left(b.from)}%"
                    style:width="{Math.max(
                      left(b.to + 1) - left(b.from),
                      0.8,
                    )}%"
                  ></span>
                </span>
              {/if}
            </li>
          {/each}
        </ul>
      {:else}
        <p class="soft">{t("book.none")}</p>
      {/if}
    {/each}
    {#if dated.length}<p class="axis soft">
        <span>{first}</span><span>{Math.round((first + last) / 2)}</span><span
          >{last}</span
        >
      </p>{/if}
  {:else}
    <p class="empty">{t("place.noBooks")}</p>
  {/if}
  {#if toRead.length || !data.books.length}
    <Prompt
      label={t("copy.agent")}
      text={agentPrompt(
        data.books.length
          ? t("prompt.readPlace", {
              place: data.place.name,
              country: data.country,
              ids: toRead
                .slice(0, 8)
                .map((b) => b.id)
                .join(", "),
            })
          : t("prompt.findBooks", {
              place: data.place.name,
              country: data.country,
            }),
      )}
    />
  {/if}
</section>

<section aria-labelledby="surnames">
  <h2 id="surnames">{t("place.surnames")}</h2>
  <ul class="names">
    {#each data.surnames as s (s.surname)}
      <li>
        <a
          href="/search?name={encodeURIComponent(s.surname)}&country={data.place
            .country ?? ''}">{s.surname}</a
        > <span class="soft">{s.n}</span>
      </li>
    {:else}
      <li class="soft">{t("place.noSurnames")}</li>
    {/each}
  </ul>
</section>

<section aria-labelledby="sites">
  <h2 id="sites">{t("place.sites")}</h2>
  <ul class="rows">
    {#each data.sites as s, i (i)}
      <li>
        {#if webUrl(s.url)}<a href={s.url} rel="external noreferrer">{s.name}</a
          >{:else}{s.name}{/if}
        <span class="soft">{s.use}</span>
      </li>
    {:else}
      <li class="soft">{t("place.noGuide")}</li>
    {/each}
  </ul>
</section>

<style>
  h1 {
    margin: 0;
  }
  .legend {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
    list-style: none;
    padding: 0;
    font-size: var(--text-s);
  }
  .swatch {
    display: inline-block;
    width: 1.5rem;
    height: 0.7rem;
    margin-right: var(--space-1);
  }
  .read {
    background: var(--ink);
  }
  .partly {
    background: repeating-linear-gradient(
      45deg,
      var(--ink) 0 3px,
      var(--line-tan) 3px 6px
    );
  }
  .unread {
    background: var(--paper);
    border: 1px solid var(--ink-soft);
  }
  h3 {
    margin: var(--space-3) 0 var(--space-1);
  }
  .timeline {
    list-style: none;
    padding: 0;
    margin: 0;
    max-height: 22rem;
    overflow-y: auto;
  }
  .timeline li {
    padding: var(--space-1) 0;
  }
  .track {
    display: block;
    position: relative;
    height: 0.7rem;
    background: var(--paper-sunk);
  }
  .bar {
    position: absolute;
    top: 0;
    bottom: 0;
  }
  .axis {
    display: flex;
    justify-content: space-between;
  }
  .names {
    columns: 11rem;
    padding-left: 1.2rem;
  }
</style>
