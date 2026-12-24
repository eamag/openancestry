<script lang="ts">
  import type { Snippet } from "svelte";
  import { t, word } from "./text.ts";
  type Item = {
    id: string;
    subject: string;
    decision: string;
    field?: string;
    value?: string;
    reason?: string;
    note?: string;
    checkedScan?: boolean;
    by?: { kind: string; name?: string };
    at?: string;
  };
  let { items = [], extra }: { items?: Item[]; extra?: Snippet<[Item]> } =
    $props();
</script>

<section aria-labelledby="history">
  <h2 id="history">{t("history.title")}</h2>
  <ul class="rows">
    {#each items as v (v.id)}
      <li>
        <strong>{word("decision", v.decision)}</strong>
        {v.field ? word("field", v.field) : ""}
        {v.value ? `→ ${v.value}` : ""}
        {v.reason ? `(${word("reason", v.reason)})` : ""}
        <div class="soft">
          {[
            v.by?.kind === "person"
              ? (v.by.name ?? t("history.person"))
              : (v.by?.name ?? v.by?.kind),
            v.checkedScan ? t("history.checked") : "",
            v.at?.slice(0, 10),
            v.note,
            v.subject,
          ]
            .filter(Boolean)
            .join(" · ")}
        </div>
        {@render extra?.(v)}
      </li>
    {:else}
      <li class="soft">{t("history.none")}</li>
    {/each}
  </ul>
</section>

<style>
  div {
    overflow-wrap: anywhere;
  }
</style>
