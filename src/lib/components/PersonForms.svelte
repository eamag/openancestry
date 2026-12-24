<script lang="ts">
  // Confirm, fix, reject, same person, report. Plain forms, one per action.
  import Gate from "./Gate.svelte";
  import { t, word } from "./text.ts";
  let {
    address,
    fields,
    name,
    query,
    canWrite,
  }: {
    address: string;
    fields: { field: string }[];
    name: string;
    query: string;
    canWrite: boolean;
  } = $props();

  const action = (a: string) => `?/${a}${query}#notice`;
  const REASONS = [
    "not-on-scan",
    "misread",
    "wrong-person",
    "duplicate",
    "spam",
    "other-evidence",
  ];
  const FIXABLE = [
    "name",
    "given",
    "surname",
    "patronymic",
    "birthDate",
    "age",
    "sex",
    "birthPlace",
    "deathDate",
    "residence",
    "status",
    "date",
    "place",
  ];
</script>

<details class="forms">
  <summary aria-label={t("form.check", { name })}
    >{t("form.checkShort")}</summary
  >
  <Gate on={canWrite}>
    <div class="set">
      <form class="stack" method="post" action={action("confirm")}>
        <h4>{t("form.confirm")}</h4>
        <input type="hidden" name="subject" value={address} />
        <label
          >{t("form.field")}
          <select name="field">
            <option value="">{t("form.allFields")}</option>
            {#each fields as f (f.field)}<option value={f.field}
                >{word("field", f.field)}</option
              >{/each}
          </select>
        </label>
        <label class="check"
          ><input type="checkbox" name="checkedScan" />
          {t("form.looked")}</label
        >
        <button>{t("form.confirm")}</button>
      </form>

      <form class="stack" method="post" action={action("fix")}>
        <h4>{t("form.fix")}</h4>
        <input type="hidden" name="subject" value={address} />
        <label
          >{t("form.field")}
          <select name="field">
            {#each FIXABLE as f (f)}<option value={f}>{word("field", f)}</option
              >{/each}
          </select>
        </label>
        <label
          >{t("form.value")}<input
            name="value"
            required
            maxlength="300"
          /></label
        >
        <label class="check"
          ><input type="checkbox" name="checkedScan" />
          {t("form.looked")}</label
        >
        <label>{t("form.note")}<input name="note" maxlength="300" /></label>
        <button>{t("form.fix")}</button>
      </form>

      <form class="stack" method="post" action={action("reject")}>
        <h4>{t("form.reject")}</h4>
        <input type="hidden" name="subject" value={address} />
        <label
          >{t("form.reason")}
          <select name="reason" required>
            <option value="">{t("form.choose")}</option>
            {#each REASONS as r (r)}<option value={r}
                >{word("reason", r)}</option
              >{/each}
          </select>
        </label>
        <label>{t("form.note")}<input name="note" maxlength="300" /></label>
        <button>{t("form.reject")}</button>
      </form>

      <form class="stack" method="post" action={action("same")}>
        <h4>{t("form.same")}</h4>
        <input type="hidden" name="subject" value={address} />
        <label>{t("form.other")}<input name="other" required /></label>
        <label
          >{t("form.relation")}
          <select name="relation">
            <option value="same">{t("relation.same")}</option>
            <option value="different">{t("relation.different")}</option>
          </select>
        </label>
        <label
          >{t("form.because")}<input
            name="because"
            required
            maxlength="300"
          /></label
        >
        <button>{t("form.link")}</button>
      </form>

      <form class="stack" method="post" action={action("report")}>
        <h4>{t("form.report")}</h4>
        <input type="hidden" name="subject" value={address} />
        <p class="soft">{t("form.reportAbout")}</p>
        <button>{t("form.report")}</button>
      </form>
    </div>
  </Gate>
</details>

<style>
  .forms {
    margin-left: auto;
  }
  .forms[open] {
    flex-basis: 100%;
  }
  summary {
    list-style: none;
    cursor: pointer;
    color: var(--link);
    text-decoration: underline;
    font-size: 0.8rem;
  }
  .set {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(14rem, 1fr));
    gap: var(--space-4);
    padding: var(--space-3) 0;
  }
  h4 {
    margin: 0;
    font: italic 500 var(--text-l) var(--font-title);
  }
  form.stack p {
    margin: 0;
  }
</style>
