<script lang="ts">
  import Seo from "#lib/components/Seo.svelte";
  import Prompt from "#lib/components/Prompt.svelte";
  import { t } from "#lib/components/text.ts";
  import { agentPrompt, runUrl } from "#lib/components/urls.ts";
  import {
    EXAMPLE_GEDCOM,
    gedcomToRecords,
    isValidSourceUrl,
    parseGedcom,
    recordsToJsonl,
    shortFileHash,
    slugify,
    type GedcomConversion,
    type ParsedGedcom,
  } from "#lib/gedcom.ts";

  let { data } = $props();

  let fileName = $state("");
  let parsed = $state<ParsedGedcom | null>(null);
  let converted = $state<GedcomConversion | null>(null);
  let parseError = $state("");
  let dragging = $state(false);
  let busy = $state(false);

  let title = $state("");
  let archive = $state("GEDCOM");
  let reference = $state("");
  let sourceUrl = $state("");
  let sourceWhere = $state("");
  let session = $state("");
  let consent = $state(false);
  let builtKey = $state("");

  const formKey = $derived(
    JSON.stringify([
      title,
      archive,
      reference,
      sourceUrl,
      sourceWhere,
      session,
    ]),
  );

  let publishing = $state(false);
  let progress = $state("");
  let publishResult = $state<{
    stored: number;
    duplicates: number;
    failed: number;
    errors: string[];
    warnings: string[];
    session: string;
  } | null>(null);

  const urlError = $derived(isValidSourceUrl(sourceUrl));
  const jsonl = $derived(
    converted && converted.readings.length
      ? recordsToJsonl(converted.document, converted.readings, converted.links)
      : "",
  );
  const sampleJson = $derived(
    converted
      ? JSON.stringify(
          converted.readings.length
            ? [converted.document, converted.readings[0]]
            : converted.document,
          null,
          2,
        )
      : "",
  );

  function newSession() {
    const day = new Date().toISOString().slice(0, 10);
    const rand = crypto.randomUUID().slice(0, 6);
    return `gedcom-${day}-${rand}`;
  }

  async function rebuild() {
    if (!parsed) {
      converted = null;
      return;
    }
    busy = true;
    publishResult = null;
    try {
      const nextSession = session.trim() || newSession();
      session = nextSession;
      converted = await gedcomToRecords(parsed, {
        title: title.trim() || "Imported GEDCOM tree",
        archive: archive.trim() || "GEDCOM",
        reference: reference.trim() || "tree",
        sourceUrl: sourceUrl.trim() || undefined,
        sourceWhere: sourceWhere.trim() || undefined,
        session: nextSession,
      });
      builtKey = JSON.stringify([
        title,
        archive,
        reference,
        sourceUrl,
        sourceWhere,
        session,
      ]);
    } finally {
      busy = false;
    }
  }

  async function loadGedcom(name: string, text: string) {
    parseError = "";
    publishResult = null;
    consent = false;
    try {
      fileName = name;
      parsed = parseGedcom(text);
      const hash = await shortFileHash(text);
      title =
        name
          .replace(/\.[^.]+$/, "")
          .replace(/[_-]+/g, " ")
          .trim() || "Family tree";
      archive = "GEDCOM";
      reference = `${slugify(name)}-${hash}`;
      sourceUrl = "";
      sourceWhere = "";
      session = newSession();
      await rebuild();
    } catch (e) {
      parsed = null;
      converted = null;
      parseError = e instanceof Error ? e.message : "Could not read this file.";
    }
  }

  async function handleFile(file: File | undefined) {
    if (!file) return;
    if (file.size > 20_000_000) {
      parseError = t("import.tooBig");
      return;
    }
    const bytes = await file.arrayBuffer();
    const text = new TextDecoder("utf-8", { fatal: false }).decode(bytes);
    await loadGedcom(file.name, text);
  }

  async function onDrop(e: DragEvent) {
    e.preventDefault();
    dragging = false;
    const file = e.dataTransfer?.files?.[0];
    await handleFile(file);
  }

  async function downloadJsonl() {
    if (urlError) return;
    if (formKey !== builtKey) await rebuild();
    if (!jsonl || !converted) return;
    const blob = new Blob([jsonl + "\n"], {
      type: "application/x-ndjson;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${slugify(fileName || title)}-records.jsonl`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function publishAll() {
    if (!consent || urlError) return;
    if (formKey !== builtKey) await rebuild();
    if (!converted || !converted.batches.length) return;
    publishing = true;
    publishResult = null;
    const total = converted.batches.length;
    let stored = 0;
    let duplicates = 0;
    let failed = 0;
    const errors: string[] = [];
    const warnings = new Set<string>();
    const activeSession = converted.document.session ?? session;

    try {
      for (let i = 0; i < total; i++) {
        progress = t("import.progress", { current: i + 1, total });
        const res = await fetch("/import/publish", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            session: activeSession,
            consent: true,
            records: converted.batches[i]!.records,
          }),
        });
        const body = (await res.json().catch(() => ({}))) as {
          error?: string;
          results?: {
            ok?: boolean;
            duplicate?: boolean;
            errors?: string[];
            warnings?: string[];
          }[];
        };
        if (!res.ok) {
          failed += converted.batches[i]!.records.length;
          errors.push(body.error ?? `Batch ${i + 1} failed (${res.status}).`);
          break;
        }
        for (const r of body.results ?? []) {
          if (r.ok) {
            if (r.duplicate) duplicates++;
            else stored++;
          } else {
            failed++;
            for (const err of r.errors ?? []) {
              if (errors.length < 20) errors.push(err);
            }
          }
          for (const w of r.warnings ?? []) {
            if (warnings.size < 15) warnings.add(w);
          }
        }
      }
      publishResult = {
        stored,
        duplicates,
        failed,
        errors,
        warnings: [...warnings],
        session: activeSession,
      };
    } catch (e) {
      publishResult = {
        stored,
        duplicates,
        failed: failed || 1,
        errors: [...errors, e instanceof Error ? e.message : t("form.server")],
        warnings: [...warnings],
        session: activeSession,
      };
    } finally {
      publishing = false;
      progress = "";
    }
  }
</script>

<Seo title={t("seo.import")} description={t("seo.importAbout")} />

<h1>{t("import.title")}</h1>
<p>{t("import.lead")}</p>
<p class="privacy">{t("import.privacy")}</p>

<section
  class={["drop", { dragging }]}
  aria-label={t("import.chooseTitle")}
  ondragover={(e) => {
    e.preventDefault();
    dragging = true;
  }}
  ondragleave={() => (dragging = false)}
  ondrop={onDrop}
>
  <h2>{t("import.chooseTitle")}</h2>
  <p class="soft">{t("import.chooseAbout")}</p>
  <div class="actions">
    <label class="file-btn">
      <span>{t("import.pickFile")}</span>
      <input
        type="file"
        accept=".ged,.gedcom,text/plain"
        onchange={(e) => {
          const input = e.currentTarget as HTMLInputElement;
          handleFile(input.files?.[0]);
          input.value = "";
        }}
      />
    </label>
    <button
      type="button"
      onclick={() => loadGedcom("exempelby-example.ged", EXAMPLE_GEDCOM)}
    >
      {t("import.tryExample")}
    </button>
  </div>
  {#if fileName && parsed}
    <p class="soft">
      {t("import.loaded", {
        file: fileName,
        individuals: parsed.individuals.size.toLocaleString("en"),
        families: parsed.families.size.toLocaleString("en"),
      })}
    </p>
  {/if}
  {#if parseError}
    <p class="err" role="alert">{parseError}</p>
  {/if}
</section>

{#if parsed && converted}
  <section class="panel" aria-labelledby="meta-heading">
    <h2 id="meta-heading">{t("import.sourceTitle")}</h2>
    <p class="soft">{t("import.sourceAbout")}</p>
    <form
      class="stack wide-form"
      onsubmit={(e) => {
        e.preventDefault();
        rebuild();
      }}
    >
      <label>
        {t("import.fieldTitle")}
        <input bind:value={title} maxlength="300" required />
      </label>
      <div class="pair">
        <label>
          {t("import.fieldArchive")}
          <input bind:value={archive} maxlength="100" required />
        </label>
        <label>
          {t("import.fieldReference")}
          <input bind:value={reference} maxlength="200" required />
        </label>
      </div>
      <label>
        {t("import.fieldUrl")}
        <input
          bind:value={sourceUrl}
          type="url"
          placeholder="https://..."
          maxlength="500"
        />
        {#if urlError}<span class="err">{urlError}</span>{/if}
      </label>
      <label>
        {t("import.fieldWhere")}
        <input
          bind:value={sourceWhere}
          placeholder={t("import.fieldWhereHint")}
          maxlength="300"
        />
      </label>
      <label>
        {t("import.fieldSession")}
        <input bind:value={session} maxlength="64" required />
      </label>
      <button type="submit" disabled={busy || !!urlError}>
        {t("import.refresh")}
      </button>
    </form>
    <p class="soft">{t("import.docIdNote", { id: converted.docId })}</p>
  </section>

  <section aria-labelledby="summary-heading">
    <h2 id="summary-heading">{t("import.summaryTitle")}</h2>
    <ul class="stats">
      <li class="good">
        <strong>{converted.stats.exportedPeople.toLocaleString("en")}</strong>
        <span>{t("import.statKept")}</span>
      </li>
      <li class="warn">
        <strong>{converted.stats.withheldPeople.toLocaleString("en")}</strong>
        <span>{t("import.statWithheld")}</span>
      </li>
      <li>
        <strong>{converted.stats.exportedEntries.toLocaleString("en")}</strong>
        <span>{t("import.statEntries")}</span>
      </li>
      <li>
        <strong>{converted.stats.linksCount.toLocaleString("en")}</strong>
        <span>{t("import.statLinks")}</span>
      </li>
      <li>
        <strong>{converted.stats.skippedFamilies.toLocaleString("en")}</strong>
        <span>{t("import.statSkipped")}</span>
      </li>
      <li>
        <strong>{converted.stats.redactedSsns.toLocaleString("en")}</strong>
        <span>{t("import.statSsn")}</span>
      </li>
    </ul>

    {#if converted.warnings.length}
      <div class="warnings">
        <h3>{t("import.warningsTitle")}</h3>
        <ul>
          {#each converted.warnings as w, i (i)}
            <li>{w}</li>
          {/each}
        </ul>
      </div>
    {/if}
  </section>

  <section aria-labelledby="export-heading">
    <h2 id="export-heading">{t("import.exportTitle")}</h2>
    <div class="cards">
      <div class="card">
        <h3>{t("import.draftTitle")}</h3>
        <p>{t("import.draftAbout")}</p>
        <button
          type="button"
          class="primary"
          disabled={!jsonl || !!urlError || busy}
          onclick={downloadJsonl}
        >
          {t("import.download")}
        </button>
        <p class="soft">
          {t("import.draftMeta", {
            records: (
              converted.readings.length +
              converted.links.length +
              (converted.readings.length ? 1 : 0)
            ).toLocaleString("en"),
            batches: converted.stats.batchCount,
          })}
        </p>
      </div>

      <div class="card">
        <h3>{t("import.publishTitle")}</h3>
        {#if data.canWrite}
          <p>{t("import.publishAbout")}</p>
          <label class="check">
            <input type="checkbox" bind:checked={consent} />
            <span>{t("import.consent")}</span>
          </label>
          <button
            type="button"
            disabled={!jsonl || !consent || !!urlError || publishing}
            onclick={publishAll}
          >
            {publishing
              ? progress || t("import.publishing")
              : t("import.publishButton", {
                  batches: converted.stats.batchCount,
                })}
          </button>
        {:else}
          <p>{t("import.signInNote")}</p>
          <a class="btn-link" href="/signin?next=/import">{t("nav.signin")}</a>
        {/if}
      </div>
    </div>

    {#if publishResult}
      <div
        class={["result", { bad: publishResult.failed > 0 }]}
        role={publishResult.failed > 0 ? "alert" : "status"}
      >
        <p>
          {t("import.publishDone", {
            stored: publishResult.stored.toLocaleString("en"),
            duplicates: publishResult.duplicates.toLocaleString("en"),
            failed: publishResult.failed.toLocaleString("en"),
          })}
          <a href={runUrl(publishResult.session)}>{t("import.viewRun")}</a>
        </p>
        {#if publishResult.errors.length}
          <ul>
            {#each publishResult.errors as err, i (i)}
              <li>{err}</li>
            {/each}
          </ul>
        {/if}
        {#if publishResult.warnings.length}
          <ul>
            {#each publishResult.warnings as w, i (i)}
              <li>{w}</li>
            {/each}
          </ul>
        {/if}
      </div>
    {/if}

    <Prompt
      label={t("import.agentLabel")}
      text={agentPrompt(t("prompt.checkGedcom"))}
    />
  </section>

  {#if converted.preview.length}
    <section aria-labelledby="preview-heading">
      <h2 id="preview-heading">{t("import.previewTitle")}</h2>
      <p class="soft">{t("import.previewAbout")}</p>
      <div class="scroll-x">
        <table>
          <thead>
            <tr>
              <th>{t("import.colEntry")}</th>
              <th>{t("import.colDate")}</th>
              <th>{t("import.colPlace")}</th>
              <th>{t("import.colPeople")}</th>
            </tr>
          </thead>
          <tbody>
            {#each converted.preview as row (row.entryId)}
              <tr>
                <td>
                  <code>{row.entryId}</code>
                  <div class="soft">{row.kind}</div>
                </td>
                <td>{row.date ?? "—"}</td>
                <td>{row.place ?? "—"}</td>
                <td>
                  <ul class="people-list">
                    {#each row.people as p, i (i)}
                      <li>
                        <span class="role">{p.role}</span>:
                        {#if p.withheld}
                          <span class="withheld"
                            >{t("import.withheldBadge")}</span
                          >
                        {:else}
                          {p.name ?? t("page.noName")}
                          {#if p.born || p.died}
                            <span class="soft">
                              ({p.born ?? "?"}–{p.died ?? ""})
                            </span>
                          {/if}
                        {/if}
                      </li>
                    {/each}
                  </ul>
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </section>
  {/if}

  <details class="raw">
    <summary>{t("import.rawTitle")}</summary>
    <pre>{sampleJson}</pre>
  </details>
{/if}

<style>
  .privacy {
    border-left: 4px solid var(--line-green);
    background: color-mix(in srgb, var(--line-green) 20%, var(--paper-raised));
    padding: var(--space-2) var(--space-3);
    border-radius: var(--radius);
  }
  .drop {
    border: 2px dashed var(--rule);
    background: var(--paper-raised);
    border-radius: var(--radius);
    padding: var(--space-4);
    margin: var(--space-4) 0;
  }
  .drop.dragging {
    border-color: var(--link);
    background: var(--paper-sunk);
  }
  .drop h2 {
    margin-top: 0;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    align-items: center;
  }
  .file-btn {
    position: relative;
    display: inline-flex;
    align-items: center;
    padding: var(--space-1) var(--space-3);
    background: var(--link);
    color: var(--paper);
    border: 1px solid var(--link);
    border-radius: var(--radius);
    cursor: pointer;
  }
  .file-btn:hover {
    background: var(--link-hover);
  }
  .file-btn input {
    position: absolute;
    inset: 0;
    opacity: 0;
    cursor: pointer;
  }
  .panel {
    background: var(--paper-raised);
    border: 1px solid var(--rule);
    border-radius: var(--radius);
    padding: var(--space-3);
    margin: var(--space-4) 0;
  }
  .panel h2 {
    margin-top: 0;
  }
  .wide-form {
    max-width: 44rem;
  }
  .pair {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
    gap: var(--space-2);
    width: 100%;
  }
  .stats {
    list-style: none;
    padding: 0;
    margin: var(--space-3) 0;
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
    gap: var(--space-2);
  }
  .stats li {
    background: var(--paper-raised);
    border: 1px solid var(--rule);
    border-top: 4px solid var(--line-tan);
    border-radius: var(--radius);
    padding: var(--space-2) var(--space-3);
    display: flex;
    flex-direction: column;
  }
  .stats li.good {
    border-top-color: var(--line-green);
  }
  .stats li.warn {
    border-top-color: var(--line-pink);
  }
  .stats strong {
    font-size: var(--text-xl);
  }
  .stats span {
    font-size: var(--text-s);
    color: var(--ink-soft);
  }
  .warnings {
    border: 1px solid var(--rule);
    background: color-mix(in srgb, var(--line-tan) 25%, var(--paper-raised));
    border-radius: var(--radius);
    padding: var(--space-2) var(--space-3);
    margin: var(--space-3) 0;
  }
  .warnings h3 {
    margin: 0 0 var(--space-1);
    font-size: var(--text-m);
  }
  .warnings ul {
    margin: 0;
    padding-left: 1.2rem;
    font-size: var(--text-s);
  }
  .cards {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(18rem, 1fr));
    gap: var(--space-3);
    margin: var(--space-3) 0;
  }
  .card {
    background: var(--paper-raised);
    border: 1px solid var(--rule);
    border-radius: var(--radius);
    padding: var(--space-3);
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    align-items: flex-start;
  }
  .card h3 {
    margin: 0;
  }
  .card p {
    margin: 0;
  }
  .primary,
  .btn-link {
    background: var(--link);
    color: var(--paper);
    border: 1px solid var(--link);
    border-radius: var(--radius);
    padding: var(--space-1) var(--space-3);
    text-decoration: none;
  }
  .primary:hover,
  .btn-link:hover {
    background: var(--link-hover);
    color: var(--paper);
  }
  .check {
    display: flex;
    gap: var(--space-2);
    align-items: flex-start;
    font-size: var(--text-s);
  }
  .result {
    border: 1px solid var(--ink-soft);
    background: color-mix(in srgb, var(--line-green) 40%, var(--paper));
    border-radius: var(--radius);
    padding: var(--space-2) var(--space-3);
    margin: var(--space-3) 0;
  }
  .result.bad {
    background: color-mix(in srgb, var(--line-pink) 45%, var(--paper));
  }
  .err {
    color: #8a1f11;
    font-size: var(--text-s);
  }
  @media (prefers-color-scheme: dark) {
    .err {
      color: #f4a49c;
    }
  }
  .people-list {
    list-style: none;
    padding: 0;
    margin: 0;
  }
  .role {
    font-weight: 600;
  }
  .withheld {
    color: var(--ink-soft);
    font-style: italic;
  }
  .raw {
    margin-top: var(--space-4);
    border: 1px solid var(--rule);
    border-radius: var(--radius);
    padding: var(--space-2) var(--space-3);
    background: var(--paper-raised);
  }
  .raw summary {
    cursor: pointer;
    font-weight: 600;
  }
  .raw pre {
    overflow-x: auto;
    font-size: 0.8125rem;
    max-height: 24rem;
  }
</style>
