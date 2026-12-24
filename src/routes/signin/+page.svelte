<script lang="ts">
  import Seo from "#lib/components/Seo.svelte";
  import Notice from "#lib/components/Notice.svelte";
  import { t } from "#lib/components/text.ts";
  let { data } = $props();
</script>

<Seo title={t("signin.title")} hidden />

<h1>{t("signin.title")}</h1>
<p>{t("signin.about")}</p>
<Notice
  form={data.error ? { error: t(`signin.error.${data.error}` as const) } : null}
/>

<form method="post" action="/api/auth/atproto/sign-in" class="stack">
  <input type="hidden" name="next" value={data.next} />
  <label>
    {t("signin.handle")}
    <input
      name="handle"
      placeholder="name.bsky.social"
      required
      maxlength="300"
      autocomplete="username"
      autocapitalize="none"
      spellcheck="false"
    />
  </label>
  <button>{t("signin.button")}</button>
</form>
<p class="soft">
  {t("signin.none")} <a href="https://bsky.app/">{t("signin.create")}</a>
</p>

<h2>{t("signin.agreeTitle")}</h2>
<ul>
  <li>{t("signin.agreePublic")}</li>
  <li>{t("signin.agreeLicence")}</li>
  <li>{t("signin.agreeLiving")}</li>
</ul>
<p class="soft">{t("signin.scope")}</p>
