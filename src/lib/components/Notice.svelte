<script lang="ts">
  // What a form did, or why it failed.
  import { t } from "./text.ts";
  let {
    form,
  }: { form?: { done?: string; error?: string; warnings?: string[] } | null } =
    $props();
</script>

{#if form?.done || form?.error}
  <div
    class={["notice", { bad: form.error }]}
    id="notice"
    role={form.error ? "alert" : "status"}
  >
    <p>{form.error ? `${t("form.failed")} ${form.error}` : form.done}</p>
    {#each form.warnings ?? [] as warning, i (i)}
      <p>{warning}</p>
    {/each}
  </div>
{/if}

<style>
  .notice {
    border: 1px solid var(--ink-soft);
    background: color-mix(in srgb, var(--line-green) 45%, var(--paper));
    border-radius: var(--radius);
    padding: 0 var(--space-3);
    margin: var(--space-3) 0;
  }
  .bad {
    background: color-mix(in srgb, var(--line-pink) 55%, var(--paper));
  }
</style>
