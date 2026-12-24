<script lang="ts">
  import { word } from "./text.ts";
  let { status }: { status: string } = $props();
</script>

<span class="status {status.replaceAll(' ', '-')}"
  >{word("status", status)}</span
>

<style>
  .status {
    display: inline-block;
    padding: 0 0.45em;
    border: 1px solid var(--rule);
    border-radius: 999px;
    font-size: var(--text-s);
    white-space: nowrap;
    color: var(--ink);
  }
  .models-agree {
    background: color-mix(in srgb, var(--line-blue) 55%, var(--paper));
  }
  .confirmed-by-a-person {
    background: color-mix(in srgb, var(--line-green) 75%, var(--paper));
    border-color: var(--line-green);
  }
  .disputed {
    background: color-mix(in srgb, var(--line-pink) 75%, var(--paper));
    border: 1px dashed var(--ink-soft);
  }
</style>
