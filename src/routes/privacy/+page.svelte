<script lang="ts">
  import Seo from "#lib/components/Seo.svelte";
  import { t } from "#lib/components/text.ts";
  import { CONTACT } from "#lib/config.ts";
</script>

<Seo title={t("privacy.title")} description={t("privacy.visit")} />

<article>
  <h1>{t("privacy.title")}</h1>
  <h2>{t("privacy.contactTitle")}</h2>
  <p>
    {t("privacy.contact")} <a href="mailto:{CONTACT}">{CONTACT}</a>. {t(
      "privacy.remove",
    )}
  </p>
  <p>{t("privacy.copies")}</p>
  <h2>{t("privacy.visitTitle")}</h2>
  <p>{t("privacy.visit")}</p>
  <h2>{t("privacy.signTitle")}</h2>
  <ul>
    <li>{t("privacy.sign1")}</li>
    <li>{t("privacy.sign2")}</li>
    <li>{t("privacy.sign3")}</li>
    <li>{t("privacy.sign4")}</li>
    <li>{t("privacy.sign5")}</li>
  </ul>
  <h2>{t("privacy.recordsTitle")}</h2>
  <p>{t("privacy.records")}</p>
  <h2>{t("privacy.uploadTitle")}</h2>
  <p>{t("privacy.upload")}</p>
</article>

<style>
  article {
    max-width: 42rem;
  }
</style>
