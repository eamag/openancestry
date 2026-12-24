<script lang="ts">
  import Seo from "#lib/components/Seo.svelte";
  import { page } from "$app/state";
  import { t } from "#lib/components/text.ts";
</script>

<Seo title={t("error.title")} hidden />

<h1>{page.status === 404 ? t("error.notFound") : t("error.title")}</h1>
<p>{page.error?.message}</p>
<p class="empty">{t("error.next")} <a href="/search">{t("nav.search")}</a></p>
