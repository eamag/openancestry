<script lang="ts">
  import Seo from "#lib/components/Seo.svelte";
  import Comments from "#lib/components/Comments.svelte";
  import FanChart from "#lib/components/FanChart.svelte";
  import Prompt from "#lib/components/Prompt.svelte";
  import Status from "#lib/components/Status.svelte";
  import { count, t, word } from "#lib/components/text.ts";
  import {
    agentPrompt,
    entryUrl,
    personUrl,
    webUrl,
  } from "#lib/components/urls.ts";
  import { PUBLIC_URL } from "#lib/config.ts";
  let { data } = $props();

  const p = $derived(data.person);
  const groups = ["parents", "spouses", "children", "siblings"] as const;
  const task = (name: string, parent: "father" | "mother", id: string) =>
    agentPrompt(
      t(parent === "father" ? "prompt.father" : "prompt.mother", { name, id }),
    );
  const roleAt = (address: string) =>
    word("role", address.split("/")[3]?.split(".")[0] ?? "");

  // One person can be opened from every record that names them. Search engines get one address.
  const main = $derived(
    [
      data.id,
      ...(p?.mentions ?? []).map((m) => m.address as string),
    ].sort()[0]!,
  );
  const born = $derived(data.story?.find((e: any) => e.what === "born"));
  const died = $derived(data.story?.find((e: any) => e.what === "died"));
  const relatives = (group: (typeof groups)[number]) =>
    p?.family[group].length
      ? p.family[group].map((r: any) => ({
          "@type": "Person",
          name: r.name,
          url: PUBLIC_URL + personUrl(r.id),
        }))
      : undefined;
  const first = $derived(data.story?.find((e: any) => e.place));
  const about = $derived(
    p &&
      [
        [p.name, p.years, first?.place].filter(Boolean).join(", "),
        ...groups
          .filter((g) => p.family[g].length)
          .map(
            (g) =>
              `${t(`family.${g}`)}: ${p.family[g]
                .slice(0, 4)
                .map((r: any) => r.name)
                .join(", ")}`,
          ),
        count("count.records", p.mentions.length),
      ].join(". "),
  );
</script>

{#if p}
  <Seo
    title={t("seo.person", {
      name: p.years ? `${p.name} (${p.years})` : p.name,
    })}
    description={about ?? undefined}
    path={personUrl(main)}
    facts={{
      "@type": "Person",
      name: p.name,
      url: PUBLIC_URL + personUrl(main),
      birthDate: born?.date,
      birthPlace: born?.place,
      deathDate: died?.date,
      parent: relatives("parents"),
      spouse: relatives("spouses"),
      children: relatives("children"),
      sibling: relatives("siblings"),
    }}
  />
{:else}
  <Seo title={t("person.rejected")} hidden />
{/if}

{#if !p}
  <h1>{t("person.rejected")}</h1>
  <ul>
    {#each data.rejected ?? [] as r, i (i)}<li>
        {r.name}: {word("reason", r.reason ?? "")}
      </li>{/each}
  </ul>
  <p class="empty">
    {t("person.rejectedNext")}
    <a href={entryUrl(data.id)}>{t("person.onPage")}</a>
  </p>
{:else}
  <h1>{p.name}</h1>
  <p>
    {#if p.years}{p.years}{/if}
    <Status status={p.status} />
  </p>

  <div class="columns">
    <div class="chart">
      <FanChart
        person={data.tree!}
        href={(x) => personUrl(x.id)}
        prompt={(child, parent) => task(child.name, parent, child.id)}
      />
      {#if !data.tree!.father && !data.tree!.mother}
        <div class="empty">
          <p>{t("person.noParents")}</p>
          <Prompt
            label={t("copy.agent")}
            text={agentPrompt(
              t("prompt.parents", { name: p.name, id: data.id }),
            )}
          />
        </div>
      {/if}
    </div>

    <div>
      <section aria-labelledby="story">
        <h2 id="story">{t("person.story")}</h2>
        <ol class="rows">
          {#each data.story ?? [] as e, i (i)}
            <li>
              <strong>{e.date ?? t("person.noDate")}</strong>
              {word("event", e.what)}{e.place ? `, ${e.place}` : ""}
              {#if !["born", "died"].includes(e.what)}<span class="soft"
                  >({t("person.as", { role: word("role", e.role) })})</span
                >{/if}
              <div class="soft">
                <a href={entryUrl(e.address)}
                  >{e.document || t("person.onPage")}</a
                >
              </div>
            </li>
          {/each}
        </ol>
      </section>

      <section aria-labelledby="family">
        <h2 id="family">{t("person.family")}</h2>
        {#each groups as g (g)}
          <h3>{t(`family.${g}`)}</h3>
          <ul>
            {#each p.family[g] as r (r.id)}
              <li>
                <a href={personUrl(r.id)}>{r.name}</a>
                {#if g === "parents" || g === "spouses"}<span class="soft"
                    >{roleAt(r.id)}</span
                  >{/if}
                {#if r.status !== "read once"}<Status status={r.status} />{/if}
              </li>
            {:else}
              <li class="soft">{t("person.noneFound")}</li>
            {/each}
          </ul>
        {/each}
      </section>
    </div>
  </div>

  <section aria-labelledby="sources">
    <h2 id="sources">{t("person.sources")}</h2>
    <p class="soft">{t("person.check")}</p>
    <ul class="rows">
      {#each p.mentions as m (m.address)}
        <li>
          <a href={entryUrl(m.address)}>{m.document || m.address}</a>
          <div class="soft">
            {[
              word("role", m.role),
              m.copied
                ? t("page.copiedShort", { who: m.copied })
                : t("page.readBy", { who: m.readers.join(", ") }),
            ].join(" · ")}
            {#if webUrl(m.source)}
              · <a href={webUrl(m.source)} rel="external noreferrer"
                >{t("source.link")}</a
              >{/if}
          </div>
        </li>
      {/each}
    </ul>
    {#if p.links.length}
      <h3>{t("person.linked")}</h3>
      <ul class="rows">
        {#each p.links as l (l.id)}
          <li>
            <a href={entryUrl(l.a)}>{roleAt(l.a)}</a>
            {word("relation", l.relation)}
            <a href={entryUrl(l.b)}>{roleAt(l.b)}</a>{l.certainty
              ? ` (${word("certainty", l.certainty)})`
              : ""}
            <div class="soft">{l.because}</div>
          </li>
        {/each}
      </ul>
    {/if}
  </section>

  <Comments items={p.comments} />
{/if}

<style>
  h1 {
    margin-bottom: 0;
  }
  .columns {
    display: grid;
    grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
    gap: var(--space-4);
    align-items: start;
  }
  h3 {
    margin: var(--space-3) 0 var(--space-1);
  }
  .columns ul:not(.rows) {
    margin: 0;
    padding-left: 1.2rem;
  }
  @media (max-width: 900px) {
    .columns {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
