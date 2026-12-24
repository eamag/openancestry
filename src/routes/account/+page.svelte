<script lang="ts">
  import Seo from "#lib/components/Seo.svelte";
  import Notice from "#lib/components/Notice.svelte";
  import Prompt from "#lib/components/Prompt.svelte";
  import { t } from "#lib/components/text.ts";
  import { runUrl } from "#lib/components/urls.ts";
  let { data, form } = $props();
</script>

<Seo title={t("account.title")} hidden />

<h1>{t("account.title")}</h1>
<p>{data.me.handle} <span class="soft">{data.me.did}</span></p>
<Notice {form} />
{#if form?.prompt}<Prompt label={t("account.once")} text={form.prompt} />{/if}

<h2>{t("account.keys")}</h2>
<p class="soft">{t("account.keysAbout")}</p>
<ul class="rows">
  {#each data.keys as key (key.id)}
    <li>
      <form method="post" action="?/revoke" class="line">
        <span
          >{key.name}
          <span class="soft"
            >{key.start}… · {t("account.made", { when: key.made ?? "" })} · {key.used
              ? t("account.used", { when: key.used })
              : t("account.unused")}</span
          ></span
        >
        <input type="hidden" name="id" value={key.id} />
        <button>{t("account.revoke")}</button>
      </form>
    </li>
  {:else}
    <li class="soft">{t("account.noKeys")}</li>
  {/each}
</ul>
<form method="post" action="?/create" class="stack">
  <label>
    {t("account.label")}
    <input
      name="name"
      required
      maxlength="60"
      placeholder={t("account.labelHint")}
    />
  </label>
  <button>{t("account.create")}</button>
</form>

{#if data.apps.length}
  <h2>{t("account.connectors")}</h2>
  <p class="soft">{t("account.connectorsAbout")}</p>
  <ul class="rows">
    {#each data.apps as app (app.id)}
      <li>
        <form method="post" action="?/disconnect" class="line">
          <span>{app.name || t("account.unnamed")}</span>
          <input type="hidden" name="id" value={app.id} />
          <button>{t("account.disconnect")}</button>
        </form>
      </li>
    {/each}
  </ul>
{/if}

<h2>{t("account.runs")}</h2>
<ul class="rows">
  {#each data.runs as run (run.session)}
    <li>
      <a href={runUrl(run.session)}>{run.session}</a>
      <span class="soft"
        >{run.n} · {run.added}{run.undone ? ` · ${t("run.undone")}` : ""}</span
      >
    </li>
  {:else}
    <li class="soft">{t("account.noRuns")}</li>
  {/each}
</ul>

<form method="post" action="?/signout" class="out">
  <button>{t("account.signout")}</button>
  <p class="soft">{t("account.signoutAbout")}</p>
</form>

<style>
  .line {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    align-items: baseline;
    justify-content: space-between;
  }
  .stack,
  .out {
    margin-top: var(--space-4);
  }
</style>
