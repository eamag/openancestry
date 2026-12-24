<script lang="ts">
  import Seo from "#lib/components/Seo.svelte";
  import Gate from "#lib/components/Gate.svelte";
  import Notice from "#lib/components/Notice.svelte";
  import { count, t } from "#lib/components/text.ts";
  import { documentUrl, pageUrl } from "#lib/components/urls.ts";
  let { data, form } = $props();
  const run = $derived(data.run);
  // Documents whose pages are listed above are not listed twice.
  const others = $derived(
    run.documents.filter((d) => !run.pages.some((p) => p.doc === d.id)),
  );
</script>

<Seo title="{t('run.title')} {run.session}" hidden />

<h1>{t("run.title")}</h1>
<p class="soft">
  {#if run.author}{t("home.from", { who: run.handle ?? run.author })} ·
  {/if}{run.session} · {run.added.slice(0, 10)}{run.by.length
    ? ` · ${t("home.by", { who: run.by.join(", ") })}`
    : ""}{run.copiedFrom.length
    ? ` · ${t("home.copied", { who: run.copiedFrom.join(", ") })}`
    : ""}
</p>
<Notice {form} />
<p>{run.counts.map((c) => count(`type.${c.type}`, c.n)).join(", ")}</p>
{#if run.deleted}<p class="empty">{t("run.deleted")}</p>{:else if run.undone}<p
    class="empty"
  >
    {t("run.undone")}
  </p>{/if}

{#if data.mayUndo && !run.deleted}
  <Gate on={data.canWrite}>
    <form method="post" action="?/undo#notice">
      <input type="hidden" name="session" value={run.session} />
      <button>{run.undone ? t("run.restore") : t("run.undo")}</button>
      <span class="soft">{t("run.about")}</span>
    </form>
    {#if data.mine}
      <form method="post" action="?/delete#notice">
        <input type="hidden" name="session" value={run.session} />
        <label
          ><input type="checkbox" name="sure" required />
          {t("run.deleteAbout")}</label
        >
        <button>{t("run.delete")}</button>
      </form>
    {/if}
  </Gate>
{/if}

{#if run.pages.length}
  <h2>{run.copiedFrom.length ? t("run.copiedPages") : t("run.pages")}</h2>
  <ul class="rows compact">
    {#each run.pages as p, i (i)}
      <li>
        <a href={pageUrl(p.doc, p.page)}
          >{p.title}{p.page ? `, ${t("page.title", { page: p.page })}` : ""}</a
        >
        <span class="soft">{count("count.entries", p.entries)}</span>
      </li>
    {/each}
  </ul>
{/if}
{#if others.length}
  <h2>{t("run.documents")}</h2>
  <ul class="rows compact">
    {#each others as d, i (i)}<li>
        <a href={documentUrl(d.id)}>{d.title}</a>
      </li>{/each}
  </ul>
{/if}

<style>
  .compact > li {
    padding: var(--space-1) 0;
  }
</style>
