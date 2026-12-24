<script lang="ts">
  import Seo from "#lib/components/Seo.svelte";
  import { page } from "$app/state";
  import { t } from "#lib/components/text.ts";
  let { data } = $props();
  // The signed request has to stay in the address when the form is sent.
  const to = (action: string) => `?/${action}&${page.url.searchParams}`;
</script>

<Seo title={t("connect.title")} hidden />

<h1>{t("connect.title")}</h1>
<p>{t("connect.ask", { app: data.app, handle: data.handle })}</p>
<p>{t("connect.goes", { host: data.host })}</p>
<p class="soft">{t("connect.warn")}</p>
<form method="post">
  <button formaction={to("allow")}>{t("connect.allow")}</button>
  <button formaction={to("deny")}>{t("connect.deny")}</button>
</form>
