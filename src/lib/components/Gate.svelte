<script lang="ts">
  // Wraps a writing form. It is switched off until the reader signs in.
  import { page } from "$app/state";
  import type { Snippet } from "svelte";
  import { t } from "./text.ts";
  let { on, children }: { on: boolean; children: Snippet } = $props();
</script>

{#if !on}<p class="soft">
    {t("form.off")}
    <a href="/signin?next={encodeURIComponent(page.url.pathname)}"
      >{t("nav.signin")}</a
    >
  </p>{/if}
<fieldset class="plain" disabled={!on}>
  {@render children()}
</fieldset>
