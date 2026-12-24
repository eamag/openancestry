<script lang="ts">
  import { t } from "./text.ts";
  let {
    items = [],
  }: { items?: { id: string; text: string; byAgent?: boolean }[] } = $props();
</script>

<section aria-labelledby="discussion">
  <h2 id="discussion">{t("comments.title")}</h2>
  <ul class="rows">
    {#each items as c (c.id)}
      <li>
        {#if c.byAgent}<span class="soft">{t("comments.agent")}</span>{/if}
        {c.text}
      </li>
    {:else}
      <li class="soft">{t("comments.none")}</li>
    {/each}
  </ul>
</section>
