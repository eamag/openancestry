<script lang="ts">
  import { t } from "./text.ts";
</script>

<form action="/search" role="search">
  <label class="wide"
    >{t("people.name")}<input
      type="search"
      name="name"
      placeholder={t("people.example")}
    /></label
  >
  <label
    >{t("search.place")}<input
      name="place"
      placeholder={t("people.placeExample")}
    /></label
  >
  <button>{t("search.button")}</button>
</form>

<style>
  form {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    gap: var(--space-2);
  }
  label {
    display: flex;
    flex-direction: column;
    flex: 1 1 9rem;
    font-size: var(--text-s);
  }
  .wide {
    flex: 2 1 14rem;
  }
  input {
    width: 100%;
    min-width: 0;
    padding: var(--space-2) var(--space-3);
    font-size: 1rem;
  }
  button {
    padding: var(--space-2) var(--space-3);
  }
</style>
