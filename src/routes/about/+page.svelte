<script lang="ts">
  import Seo from "#lib/components/Seo.svelte";
  import Prompt from "#lib/components/Prompt.svelte";
  import { t } from "#lib/components/text.ts";
  import { agentPrompt } from "#lib/components/urls.ts";
  import { CONTACT, PUBLIC_NAME } from "#lib/config.ts";
</script>

<Seo
  title={t("about.title")}
  description={t("about.lead", { name: PUBLIC_NAME })}
/>

<article>
  <h1>{t("about.title")}</h1>
  <p>{t("about.lead", { name: PUBLIC_NAME })}</p>
  <h2>{t("about.whyTitle")}</h2>
  <p>{t("about.why")}</p>
  <h2>{t("about.howTitle")}</h2>
  <ol>
    <li>{t("about.how1")}</li>
    <li>{t("about.how2")}</li>
    <li>{t("about.how3")}</li>
  </ol>
  <h2>{t("about.trustTitle")}</h2>
  <p>{t("about.trust")}</p>
  <h2>{t("about.ownTitle")}</h2>
  <p>
    {t("about.own")}
    <a href="https://atproto.com" rel="external noreferrer">AT Protocol</a> ·
    <a href="https://archive.org" rel="external noreferrer">Internet Archive</a>
    ·
    <a
      href="https://creativecommons.org/licenses/by-sa/4.0/"
      rel="external noreferrer">CC BY-SA 4.0</a
    >
  </p>
  <h2>{t("about.livingTitle")}</h2>
  <p>{t("about.living")} <a href="/privacy">{t("privacy.title")}</a></p>
  <h2>{t("about.moneyTitle")}</h2>
  <p>{t("about.money")}</p>
  <h2>{t("about.notTitle")}</h2>
  <p>{t("about.not")}</p>
  <h2>{t("about.startTitle")}</h2>
  <Prompt label={t("home.line")} text={agentPrompt(t("prompt.everything"))} />
  <h2>{t("about.contactTitle")}</h2>
  <p>{t("about.contact")} <a href="mailto:{CONTACT}">{CONTACT}</a></p>
</article>

<style>
  article {
    max-width: 42rem;
  }
</style>
