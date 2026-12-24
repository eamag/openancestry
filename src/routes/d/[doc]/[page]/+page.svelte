<script lang="ts">
  import Seo from "#lib/components/Seo.svelte";
  import Comments from "#lib/components/Comments.svelte";
  import Gate from "#lib/components/Gate.svelte";
  import History from "#lib/components/History.svelte";
  import Notice from "#lib/components/Notice.svelte";
  import PersonForms from "#lib/components/PersonForms.svelte";
  import Prompt from "#lib/components/Prompt.svelte";
  import Status from "#lib/components/Status.svelte";
  import { showDate } from "#lib/components/dates.ts";
  import { mayShowScan, sourceLinks } from "#lib/components/Rights.ts";
  import { t, word } from "#lib/components/text.ts";
  import {
    agentPrompt,
    documentUrl,
    pageUrl,
    personUrl,
    webUrl,
  } from "#lib/components/urls.ts";
  import type { Field } from "./fields.server.ts";
  let { data, form } = $props();

  // "Father of the bride", "Mother of son 2".
  function roleName(role: string, n?: number, of?: string) {
    // Numbers only tell apart people with the same role in one entry; `of` already does that.
    const own = `${word("role", role)}${n && n > 1 && !of ? ` ${n}` : ""}`;
    if (!of) return own;
    const [whose = "", number] = of.split(".");
    const other = word("role", whose).toLowerCase();
    return number
      ? t("role.ofNumber", { role: own, of: other, n: number })
      : t("role.of", { role: own, of: other });
  }

  // A field gets its own status only where it differs from the rest of the person or entry.
  const differs = (f: Field, usual: string) =>
    f.status !== usual || f.fixed || f.also.length > 0;

  const DATES = ["date", "birthDate", "deathDate"];
  const show = (field: string, value: string) =>
    DATES.includes(field)
      ? showDate(value)
      : field === "sex"
        ? word("sex", value).toLowerCase()
        : value;

  function words(f: Field, alone = false) {
    const value = show(f.field, f.value);
    const original = f.written ? ` (“${f.written}”)` : "";
    if (f.field === "birthDate") return `${t("page.born")} ${value}${original}`;
    if (f.field === "deathDate") return `${t("page.died")} ${value}${original}`;
    if (f.field === "age") return t("page.age", { age: value });
    if (f.field === "birthPlace")
      return `${alone ? `${t("page.born")} ` : ""}${t("page.in", { place: value })}`;
    if (f.field === "residence") return t("page.from", { place: value });
    return `${value}${original}`;
  }

  const ORDER = [
    "birthDate",
    "birthPlace",
    "age",
    "sex",
    "deathDate",
    "residence",
    "status",
  ];
  /** The facts of one person. Sex only if it is in question, the home only where it is not the entry's place. */
  function facts(fields: Field[], place: string | undefined, usual: string) {
    return ORDER.flatMap((name) => {
      const f = fields.find((x) => x.field === name);
      if (!f) return [];
      if (!differs(f, usual)) {
        if (name === "sex") return [];
        if (name === "residence" && f.value === place) return [];
      }
      return [f];
    });
  }

  const doc = $derived(data.document);
  const scan = $derived(webUrl(data.image));
  const shown = $derived(
    !!scan?.startsWith("https://") && mayShowScan(doc?.sources ?? []),
  );
  // A lighter size of the same image from IIIF servers.
  const small = $derived(
    scan?.replace("/full/max/0/default.jpg", "/full/1200,/0/default.jpg"),
  );
  const query = $derived(
    `${data.only ? `&entry=${encodeURIComponent(data.only)}` : ""}${data.offset ? `&offset=${data.offset}` : ""}`,
  );
  const heading = $derived(
    data.page ? t("page.title", { page: data.page }) : t("page.index"),
  );
  const more = (offset: number) =>
    `${pageUrl(data.doc, data.page)}?offset=${offset}`;

  const names = (index: boolean) =>
    [
      ...new Set(
        data.readings.filter((r) => r.index === index).map((r) => r.reader),
      ),
    ].join(", ");
  const source = $derived(
    [
      names(false) && t("page.readByLine", { who: names(false) }),
      names(true) && t("page.copied", { who: names(true) }),
      data.readings.some((r) => r.complete === false) &&
        t(data.base === "index" ? "page.incompleteCopy" : "page.incomplete"),
    ]
      .filter(Boolean)
      .join(" "),
  );
</script>

<Seo
  title="{heading} · {data.title}"
  description={t("seo.pageAbout", {
    page: heading,
    title: data.title,
    archive: doc?.archive ?? "",
  })}
  path={data.offset ? more(data.offset) : pageUrl(data.doc, data.page)}
  hidden={!data.entries.length}
/>

{#snippet flag(f: Field)}
  {#if f.status !== data.base}<Status status={f.status} />{/if}
  {#if f.fixed}<span class="soft">{t("page.fixedByHand")}</span>{/if}
  {#each f.also as a (a.value)}
    <span class="soft"
      >{t("page.readAs", {
        values: show(f.field, a.value),
        who: a.readers.join(", "),
      })}</span
    >
  {/each}
{/snippet}

<p class="crumb soft"><a href={documentUrl(data.doc)}>{data.title}</a></p>
<div class="top">
  <h1>{heading}</h1>
  {#if data.page}
    <nav class="turn" aria-label={t("page.turn")}>
      {#if data.page > 1}<a href={pageUrl(data.doc, data.page - 1)}
          >{t("page.prev", { page: data.page - 1 })}</a
        >{/if}
      {#if !doc?.pages || data.page < doc.pages}<a
          href={pageUrl(data.doc, data.page + 1)}
          >{t("page.next", { page: data.page + 1 })}</a
        >{/if}
    </nav>
  {/if}
  {#if source}<p class="soft">{source}</p>{/if}
</div>

<Notice {form} />

<div class={["columns", { two: data.page > 0 }]}>
  {#if data.page > 0}
    <div class="scan">
      {#if shown}
        <a href={scan} rel="external noreferrer">
          <img
            src={small}
            alt={t("page.scanAlt", { page: data.page, title: data.title })}
            referrerpolicy="no-referrer"
          />
        </a>
        <p class="soft">
          {t("page.scanFrom", { archive: doc?.archive ?? "" })}
        </p>
      {:else}
        <div class="empty">
          <p>{t("page.scanElsewhere")}</p>
          {#if scan}<p>
              <a href={scan} rel="external noreferrer">{t("page.scanOpen")}</a>
            </p>{/if}
          {#each sourceLinks(doc?.sources ?? []) as s, i (i)}
            <p>
              <a href={s.url} rel="external noreferrer"
                >{word("source", s.kind ?? "link")}</a
              >
            </p>
          {/each}
        </div>
      {/if}
    </div>
  {/if}

  <div class="entries">
    {#if data.only}<p>
        <a href={pageUrl(data.doc, data.page)}>{t("page.all")}</a>
      </p>{/if}
    {#each data.entries as e (e.key)}
      {const place = $derived(e.fields.find((f) => f.field === "place")?.value)}
      <article id={e.key}>
        <h2>
          {#if e.id.length <= 8}<span class="number">{e.id}</span>{/if}
          <span class="kind">{word("kind", e.kind)}</span>
          {#each e.fields as f (f.field)}
            <span>{words(f)} {@render flag(f)}</span>
          {/each}
          {#if webUrl(e.url)}
            <a class="original" href={webUrl(e.url)} rel="external noreferrer"
              >{t("page.scanShort")}</a
            >
          {/if}
        </h2>
        {#each e.texts as text, i (i)}<blockquote>{text}</blockquote>{/each}
        {#each e.notes as note, i (i)}<p class="note soft">{note}</p>{/each}

        {#each e.people as p, i (i)}
          {const role = $derived(roleName(p.role, p.n, p.of))}
          <section class="person" aria-label={role}>
            {#if "withheld" in p}
              <p>
                <span class="role">{role}</span>
                <span class="soft">{t("page.withheld")}</span>
              </p>
            {:else if "rejected" in p}
              <div class="who">
                <span class="role">{role}</span>
                <span class="soft"
                  >{t("page.rejected", {
                    reason: word("reason", p.rejected),
                  })}</span
                >
                <details class="object">
                  <summary>{t("form.object")}</summary>
                  <Gate on={data.canWrite}>
                    <form
                      class="stack"
                      method="post"
                      action="?/confirm{query}#notice"
                    >
                      <input type="hidden" name="subject" value={p.address} />
                      <label class="check"
                        ><input type="checkbox" name="checkedScan" />
                        {t("form.looked")}</label
                      >
                      <button>{t("form.object")}</button>
                    </form>
                  </Gate>
                </details>
              </div>
            {:else}
              {const name = $derived(p.fields.find((f) => f.field === "name"))}
              {const status = $derived(name?.status ?? data.base)}
              {const list = $derived(facts(p.fields, place, status))}
              {const loose = $derived(
                p.doubts.filter(
                  (d) =>
                    d.field !== "name" &&
                    !list.some((f) => f.field === d.field),
                ),
              )}
              <div class="who">
                {#if p.role !== "other"}<span class="role">{role}</span>{/if}
                <h3>
                  <a href={personUrl(p.address)}
                    >{name?.value ?? t("page.noName")}</a
                  >
                </h3>
                {#if p.latin}<span class="soft">{p.latin}</span>{/if}
                {#each p.doubts.filter((d) => d.field === "name") as d, j (j)}
                  <span class="doubt" title={d.note}
                    >{t("page.unsure", { values: d.other.join(", ") })}</span
                  >
                {/each}
                <Status {status} />
                {#if name && (name.fixed || name.also.length)}
                  {#if name.fixed}<span class="soft"
                      >{t("page.fixedByHand")}</span
                    >{/if}
                  {#each name.also as a (a.value)}
                    <span class="soft"
                      >{t("page.readAs", {
                        values: a.value,
                        who: a.readers.join(", "),
                      })}</span
                    >
                  {/each}
                {/if}
                <PersonForms
                  address={p.address}
                  fields={p.fields}
                  name={name?.value ?? role}
                  {query}
                  canWrite={data.canWrite}
                />
              </div>
              {#if list.length || loose.length || p.note}
                <p class="facts">
                  {#each list as f, j (f.field)}
                    <span class="fact">
                      {const after = $derived(
                        list[j - 1]?.field === "birthDate",
                      )}
                      {#if j && !(after && f.field === "birthPlace")}<span
                          aria-hidden="true">·&nbsp;</span
                        >{/if}{words(f, !after)}
                      {#each p.doubts.filter((d) => d.field === f.field) as d, k (k)}
                        <span class="doubt" title={d.note}
                          >{t("page.unsure", {
                            values: d.other.join(", "),
                          })}</span
                        >
                      {/each}
                      {#if differs(f, status)}
                        {#if f.status !== status}<Status
                            status={f.status}
                          />{/if}
                        {#if f.fixed}<span class="soft"
                            >{t("page.fixedByHand")}</span
                          >{/if}
                        {#each f.also as a (a.value)}
                          <span class="soft"
                            >{t("page.readAs", {
                              values: show(f.field, a.value),
                              who: a.readers.join(", "),
                            })}</span
                          >
                        {/each}
                      {/if}
                    </span>
                  {/each}
                  {#each loose as d, j (j)}
                    <span class="doubt"
                      >{t("page.unsureOf", {
                        field: word("field", d.field).toLowerCase(),
                        values: d.other.join(", "),
                      })}</span
                    >
                  {/each}
                  {#if p.note}<span class="soft">{p.note}</span>{/if}
                </p>
              {/if}
            {/if}
          </section>
        {/each}
      </article>
    {:else}
      {#if !data.only && data.readings.length && data.readings.every((r) => r.empty && r.note)}
        <div class="empty">
          {#each data.readings as r, i (i)}
            <p>{t("page.nothing", { note: r.note!, who: r.reader })}</p>
          {/each}
        </div>
      {:else}
        <div class="empty">
          <p>{t("page.unread")}</p>
          <Prompt
            label={t("copy.agent")}
            text={agentPrompt(
              t("prompt.readPage", {
                id: `${data.doc}/${data.page}`,
                title: data.title,
              }),
            )}
          />
        </div>
      {/if}
    {/each}

    {#if !data.only && (data.offset || data.nextOffset)}
      <nav class="turn" aria-label={t("page.more")}>
        {#if data.offset}<a href={more(Math.max(0, data.offset - data.atOnce))}
            >{t("page.earlier")}</a
          >{/if}
        {#if data.nextOffset}<a href={more(data.nextOffset)}
            >{t("page.later")}</a
          >{/if}
      </nav>
    {/if}
  </div>
</div>

{#if data.readings.length}
  <History items={data.history}>
    {#snippet extra(v)}
      {#if v.decision === "reject"}
        <Gate on={data.canWrite}>
          <form method="post" action="?/confirm{query}#notice">
            <input type="hidden" name="subject" value={v.subject} />
            <button>{t("form.object")}</button>
          </form>
        </Gate>
      {/if}
    {/snippet}
  </History>
  <Comments items={data.comments} />
{/if}

<style>
  .crumb {
    margin: 0;
  }
  .top {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0 var(--space-4);
    margin-bottom: var(--space-2);
  }
  h1 {
    margin: 0;
    font-size: var(--text-xl);
  }
  .top p {
    margin: 0;
  }
  .turn {
    display: flex;
    gap: var(--space-3);
  }
  .columns.two {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: var(--space-4);
    align-items: start;
  }
  .scan {
    position: sticky;
    top: var(--space-2);
    max-height: calc(100vh - 2 * var(--space-2));
    overflow: auto;
  }
  img {
    width: 100%;
    height: auto;
    border: 1px solid var(--rule);
  }
  .entries {
    font-size: var(--text-s);
    line-height: 1.35;
  }
  article {
    border-top: 2px solid var(--rule);
    padding: var(--space-1) 0 var(--space-2);
    scroll-margin-top: var(--space-2);
  }
  article h2 {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0 var(--space-2);
    margin: 0;
    font: 400 var(--text-s) var(--font-data);
    color: var(--ink-soft);
  }
  .number {
    min-width: 2.2rem;
    font-weight: 700;
    color: var(--ink);
  }
  .kind {
    font: italic 500 var(--text-m) var(--font-title);
    color: var(--ink);
  }
  .original {
    margin-left: auto;
  }
  .note {
    margin: 0;
  }
  .person {
    padding: 0.2rem 0;
    border-top: 1px solid var(--rule);
  }
  article h2 + .person,
  .note + .person {
    border-top: 0;
  }
  .person p {
    margin: 0;
  }
  .who {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0 var(--space-2);
  }
  h3 {
    margin: 0;
    font: 600 var(--text-m) var(--font-data);
  }
  .role {
    color: var(--ink-soft);
  }
  .facts {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    column-gap: 0.35rem;
    overflow-wrap: anywhere;
  }
  .doubt {
    border-bottom: 1px dotted var(--ink);
    font-style: italic;
  }
  .entries :global(.status) {
    font-size: 0.75rem;
  }
  .object summary {
    cursor: pointer;
    color: var(--link);
  }
  blockquote {
    margin: var(--space-1) 0;
    padding-left: var(--space-2);
    border-left: 3px solid var(--rule);
  }
  /* Without a scan there is room for the facts beside the name. */
  @media (min-width: 801px) {
    .columns:not(.two) .person {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      align-items: baseline;
      column-gap: var(--space-3);
    }
  }
  @media (max-width: 800px) {
    .columns.two {
      display: block;
    }
    .scan {
      position: static;
      max-height: 22rem;
      margin-bottom: var(--space-3);
    }
  }
</style>
