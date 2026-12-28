<script lang="ts">
  import Seo from "#lib/components/Seo.svelte";
  import Prompt from "#lib/components/Prompt.svelte";
  import { t } from "#lib/components/text.ts";
  import { agentPrompt } from "#lib/components/urls.ts";
  import { PUBLIC_NAME, PUBLIC_URL } from "#lib/config.ts";
</script>

<Seo
  title={t("seo.download")}
  description={t("seo.downloadAbout")}
  facts={{
    "@type": "Dataset",
    name: t("seo.dataset", { name: PUBLIC_NAME }),
    description: t("seo.datasetAbout"),
    url: `${PUBLIC_URL}/download`,
    license: "https://creativecommons.org/licenses/by-sa/4.0/",
    isAccessibleForFree: true,
    creator: { "@type": "Organization", name: PUBLIC_NAME, url: PUBLIC_URL },
  }}
/>

<h1>{t("download.title")}</h1>
<p>{t("download.about")}</p>
<p class="empty">{t("download.none")}</p>

<h2>{t("download.licences")}</h2>
<ul>
  <li>
    {t("download.added")}
    <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>
  </li>
  <li>{t("download.copied")}</li>
  <li>{t("download.code")}</li>
</ul>

<h2>{t("download.now")}</h2>
<p>
  {t("download.import")} <a href="/import">{t("nav.import")}</a>.
</p>
<p>
  {t("download.api")} <a href="/agent.md" data-sveltekit-reload>/agent.md</a>
</p>
<Prompt label={t("copy.agent")} text={agentPrompt(t("prompt.export"))} />

<h2>{t("download.developers")}</h2>
<ul>
  <li>
    <a href="/records.md" data-sveltekit-reload>/records.md</a>
    {t("download.records")}
  </li>
  <li>
    <a href="/api.md" data-sveltekit-reload>/api.md</a>
    {t("download.apiDoc")}
  </li>
</ul>
