<script lang="ts">
  import Seo from "#lib/components/Seo.svelte";
  import Prompt from "#lib/components/Prompt.svelte";
  import Status from "#lib/components/Status.svelte";
  import { count, countryName, t, word, years } from "#lib/components/text.ts";
  import {
    agentPrompt,
    documentUrl,
    personUrl,
    placeUrl,
    webUrl,
  } from "#lib/components/urls.ts";
  let { data } = $props();

  const q = $derived(data.query);
  const people = $derived(data.results?.people ?? []);
  const what = $derived(
    [
      q.name,
      q.place,
      q.place.includes(countryName(q.country)) ? "" : countryName(q.country),
      q.from || q.to ? `${q.from || "…"}–${q.to || "…"}` : "",
    ]
      .filter(Boolean)
      .join(", "),
  );
  // Unread books the text match below does not already list.
  const unread = $derived(data.results?.documents ?? []);
  const nothing = $derived(data.nothing);
</script>

<Seo title={t("search.title")} hidden />

<h1>{t("search.title")}</h1>

<form action="/search" role="search">
  <label class="wide"
    >{t("search.name")}<input type="search" name="name" value={q.name} /></label
  >
  <label>{t("search.place")}<input name="place" value={q.place} /></label>
  <label class="year"
    >{t("search.from")}<input
      type="number"
      name="from"
      min="1000"
      max="2100"
      value={q.from}
    /></label
  >
  <label class="year"
    >{t("search.to")}<input
      type="number"
      name="to"
      min="1000"
      max="2100"
      value={q.to}
    /></label
  >
  {#if q.country}<input type="hidden" name="country" value={q.country} />{/if}
  <button>{t("search.button")}</button>
</form>

{#if data.error}<p class="empty" role="alert">{data.error}</p>{/if}

{#if !data.results && !data.error}
  <p class="empty">{t("search.start")}</p>
{:else if data.results}
  {#if people.length || !nothing}
    <section aria-labelledby="people">
      <h2 id="people">{t("search.people")}</h2>
      {#if q.country}<p class="soft">
          {t("search.country", { country: countryName(q.country) })}
        </p>{/if}
      <ul class="rows">
        {#each people as p (p.id)}
          <li>
            <h3>
              <a href={personUrl(p.id)}>{p.name}</a>{#if p.latin}<span
                  class="soft"
                >
                  {p.latin}</span
                >{/if}
            </h3>
            <p class="facts">
              {[
                p.year,
                word("role", p.role),
                p.born && t("search.born", { date: p.born }),
                p.place,
                p.documentPlace &&
                !p.place?.includes(p.documentPlace.split(" (")[0]!)
                  ? p.documentPlace
                  : "",
              ]
                .filter(Boolean)
                .join(" · ")}
              <Status status={p.status} />
              {#if p.weak}<span class="soft">{t("search.weak")}</span>{/if}
            </p>
            {#if p.others.length}
              <p class="soft">{t("search.with")} {p.others.join("; ")}</p>
            {/if}
            {#if webUrl(p.source)}
              <a class="soft" href={webUrl(p.source)} rel="external noreferrer"
                >{t("source.link")}</a
              >
            {/if}
          </li>
        {:else}
          <li class="empty">{t("search.noPeople")}</li>
        {/each}
      </ul>
      {#if data.results.more}<p class="soft">
          {count("search.more", data.results.more)}
        </p>{/if}
    </section>
  {/if}

  {#if nothing}
    <section aria-labelledby="none">
      <h2 id="none">{t("none.title", { what: what || t("none.anyone") })}</h2>
      <p>{t("none.about", { countries: nothing.most.join(", ") })}</p>
      <Prompt
        label={t("none.agent")}
        text={agentPrompt(t("prompt.search", { what }))}
      />
      <p class="soft">{t("none.young")}</p>

      {#if nothing.wider.length}
        <h3>{t("none.wider")}</h3>
        <ul>
          {#each nothing.wider as p (p.id)}
            <li>
              <a href={personUrl(p.id)}>{p.name}</a>
              <span class="soft"
                >{[p.year, p.place].filter(Boolean).join(" · ")}</span
              >
            </li>
          {/each}
        </ul>
        <p>
          <a href="/search?name={encodeURIComponent(q.name)}"
            >{t("none.widerAll", { name: q.name })}</a
          >
        </p>
      {/if}

      <h3>{t("none.self")}</h3>
      <form action="/search">
        {#each ["name", "place", "from", "to"] as const as key (key)}{#if q[key]}<input
              type="hidden"
              name={key}
              value={q[key]}
            />{/if}{/each}
        <label
          >{t("none.country")}
          <select name="country" required>
            <option value="">{t("none.choose")}</option>
            {#each nothing.countries as c (c.code)}<option
                value={c.code}
                selected={c.code === nothing.country}>{c.name}</option
              >{/each}
          </select>
        </label>
        <button>{t("none.show")}</button>
      </form>
      {#if nothing.sites.length}
        <ul>
          {#each nothing.sites as s, i (i)}<li>
              <a href={s.url} rel="external noreferrer">{s.name}</a>
            </li>{/each}
        </ul>
      {:else if nothing.country}
        <p>{t("none.noSites", { country: countryName(nothing.country) })}</p>
        <Prompt
          label={t("copy.agent")}
          text={agentPrompt(
            t("prompt.findSites", { country: countryName(nothing.country) }),
          )}
        />
      {/if}
      {#if nothing.unread.length}
        <h3>{t("none.unread", { country: countryName(nothing.country) })}</h3>
        <ul>
          {#each nothing.unread as d (d.id)}
            <li>
              <a href={documentUrl(d.id)}>{d.title}</a>
              <span class="soft"
                >{count("search.unreadPages", d.unreadPages)}</span
              >
            </li>
          {/each}
        </ul>
      {/if}
    </section>
  {/if}

  {#if data.results.rejected.length}
    <section aria-labelledby="rejected">
      <h2 id="rejected">{t("search.rejected")}</h2>
      <ul>
        {#each data.results.rejected as r (r.id)}
          <li>
            {r.name}: {word("reason", r.reason ?? "")}{r.note
              ? `. ${r.note}`
              : ""}
          </li>
        {/each}
      </ul>
    </section>
  {/if}

  {#if data.documents.length || !nothing}
    <section aria-labelledby="documents">
      <h2 id="documents">{t("search.documents")}</h2>
      <ul class="rows">
        {#each data.documents as d (d.id)}
          <li>
            <a href={documentUrl(d.id)}>{d.title}</a>
            <div class="soft">
              {[
                years(d.from, d.to),
                d.copied
                  ? t("page.copiedShort", { who: d.copied })
                  : d.pages
                    ? t("doc.readOf", { read: d.read, pages: d.pages })
                    : d.read
                      ? t("book.partly")
                      : t("book.unread"),
              ]
                .filter(Boolean)
                .join(" · ")}
            </div>
          </li>
        {:else}
          <li class="soft">{t("search.noDocuments")}</li>
        {/each}
      </ul>
    </section>
  {/if}

  {#if !nothing || ((q.name || q.place) && data.places.length)}
    <section aria-labelledby="places">
      <h2 id="places">{t("search.places")}</h2>
      <ul class="rows">
        {#each data.places as p (p.id)}
          <li>
            <a href={placeUrl(p.name, p.country)}>{p.label}</a>
            <span class="soft"
              >{[
                countryName(p.country),
                p.entries && count("count.entries", p.entries),
              ]
                .filter(Boolean)
                .join(", ")}</span
            >
          </li>
        {:else}
          <li class="soft">{t("search.noPlaces")}</li>
        {/each}
      </ul>
    </section>
  {/if}

  {#if people.filter((p) => !p.weak).length < 3}
    {#if unread.length && !nothing?.unread.length}
      <section aria-labelledby="unread">
        <h2 id="unread">{t("search.unread")}</h2>
        <ul class="rows">
          {#each unread as d (d.id)}
            <li>
              <a href={documentUrl(d.id)}>{d.title}</a>
              <span class="soft"
                >{count("search.unreadPages", d.unreadPages)}</span
              >
            </li>
          {/each}
        </ul>
      </section>
    {/if}
    {#if data.results.emptySearches.length}
      <section aria-labelledby="nothing">
        <h2 id="nothing">{t("search.nothing")}</h2>
        <ul class="rows">
          {#each data.results.emptySearches as s (s.id)}
            <li>
              {t("search.searched", {
                names: s.names.join(", "),
                where: s.where,
              })}
              <span class="soft"
                >{years(s.years[0], s.years[1])}{s.pages
                  ? `, ${s.pages}`
                  : ""}</span
              >
            </li>
          {/each}
        </ul>
      </section>
    {/if}
    {#if !nothing}<Prompt
        label={t("search.agent")}
        text={agentPrompt(t("prompt.search", { what }))}
      />{/if}
  {/if}
{/if}

<style>
  form {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    gap: var(--space-2);
  }
  label {
    display: flex;
    flex-direction: column;
    flex: 1 1 12rem;
    font-size: var(--text-s);
  }
  .wide {
    flex-basis: 18rem;
  }
  .year {
    flex: 0 1 8rem;
  }
  input {
    width: 100%;
    min-width: 0;
  }
  h3 {
    margin: 0;
  }
  li p {
    margin: var(--space-1) 0;
  }
</style>
