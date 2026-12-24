<script lang="ts">
  import Seo from "#lib/components/Seo.svelte";
  import { count, t, word, years } from "#lib/components/text.ts";
  import { webUrl } from "#lib/components/urls.ts";
  import { REPOSITORY } from "#lib/config.ts";
  let { data } = $props();
</script>

<Seo title={t("seo.sources")} description={t("seo.sourcesAbout")} />

<h1>{t("sources.title")}</h1>
<p>{t("sources.about")}</p>

{#each data.countries as c (c.name)}
  <section>
    <h2>{c.name || t("sources.noCountry")}</h2>
    {#if c.holdings.length}
      <h3>{t("sources.here")}</h3>
      <ul class="rows">
        {#each c.holdings as h (h.archive)}
          <li>
            <a href="/search?name={encodeURIComponent(h.archive)}"
              >{h.archive}</a
            >
            <div class="soft">
              {[
                count("count.documents", h.documents),
                t("sources.read", { n: h.read }),
                years(h.from, h.to),
                t("doc.rights", {
                  rights: h.rights.map((r) => word("rights", r)).join(", "),
                }),
              ]
                .filter(Boolean)
                .join(" · ")}
            </div>
          </li>
        {/each}
      </ul>
    {/if}
    {#if c.sites.length}
      <h3>{t("sources.sites")}</h3>
      <ul class="rows">
        {#each c.sites as s, i (i)}
          <li>
            {#if webUrl(s.url)}<a href={s.url} rel="external noreferrer"
                >{s.name}</a
              >{:else}<strong>{s.name}</strong>{/if}
            <div>{t("sources.agents", { use: s.use })}</div>
            {const link = $derived(
              webUrl(
                s.terms
                  .split(/[\s:;,]+(?=\s|$)|\s/)[0]
                  ?.replace(/[:;,.]+$/, ""),
              ),
            )}
            <div class="soft">
              {t("sources.terms")}
              {#if link}<a href={link} rel="external noreferrer">{link}</a
                >{s.terms.slice(link.length)}{:else}{s.terms}{/if}
            </div>
          </li>
        {/each}
      </ul>
    {/if}
  </section>
{:else}
  <p class="empty">{t("sources.empty")}</p>
{/each}

<section aria-labelledby="add">
  <h2 id="add">{t("sources.add")}</h2>
  <p>{t("sources.how")} <a href={REPOSITORY} rel="external">GitHub</a></p>
</section>
