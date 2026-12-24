<script lang="ts">
  // A line or prompt for the reader's agent. Without JavaScript it can be selected and copied by hand.
  import { onMount } from "svelte";
  import { t } from "./text.ts";
  let { text, label }: { text: string; label: string } = $props();

  let ready = $state(false);
  let said = $state("");
  onMount(() => void (ready = true));

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      said = t("copy.done");
    } catch {
      said = t("copy.failed");
    }
  }
</script>

<div class="prompt">
  <p class="label">{label}</p>
  <p class="text">{text}</p>
  {#if ready}
    <button type="button" onclick={copy}>{t("copy.button")}</button>
    <span role="status">{said}</span>
  {/if}
</div>

<style>
  .prompt {
    background: var(--paper-sunk);
    border-radius: var(--radius);
    padding: var(--space-3);
    margin: var(--space-3) 0;
  }
  p {
    margin: 0 0 var(--space-2);
  }
  .label {
    font-size: var(--text-s);
    color: var(--ink-soft);
  }
  .text {
    user-select: all;
    overflow-wrap: anywhere;
  }
  span {
    font-size: var(--text-s);
    margin-left: var(--space-2);
  }
</style>
