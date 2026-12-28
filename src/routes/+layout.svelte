<script lang="ts">
  import { page } from "$app/state";
  import "#lib/theme.css";
  import { t } from "#lib/components/text.ts";
  import { PUBLIC_NAME, REPOSITORY } from "#lib/config.ts";
  let { data, children } = $props();
</script>

<svelte:head>
  <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
</svelte:head>

<a class="skip" href="#main">{t("nav.skip")}</a>
<header>
  <a class="name" href="/"
    ><img src="/favicon.svg" alt="" width="28" height="28" />{PUBLIC_NAME}</a
  >
  <nav aria-label={t("nav.label")}>
    {#each [["/people", t("nav.people")], ["/search", t("nav.search")], ["/map", t("nav.map")], ["/sources", t("nav.sources")], ["/import", t("nav.import")], ["/download", t("nav.download")], ["/about", t("nav.about")]] as [href, label] (href)}
      <a {href} aria-current={page.url.pathname === href ? "page" : undefined}
        >{label}</a
      >
    {/each}
    <a href="/agent.md" data-sveltekit-reload>{t("nav.agent")}</a>
    {#if data.person}
      <a
        class="who"
        href="/account"
        aria-current={page.url.pathname === "/account" ? "page" : undefined}
        >{data.person.handle}</a
      >
    {:else}
      <a
        class="button"
        href="/signin"
        aria-current={page.url.pathname === "/signin" ? "page" : undefined}
        >{t("nav.signin")}</a
      >
    {/if}
  </nav>
</header>
<main
  id="main"
  class={{
    wide: page.route.id === "/map",
    roomy: page.route.id === "/" || page.route.id === "/d/[doc]/[page]",
  }}
>
  {@render children()}
</main>
<footer>
  <p>
    {t("footer.data")}
    <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>. {t(
      "footer.sources",
    )}
  </p>
  <p>{t("footer.living")}</p>
  <p>
    <a href="/about">{t("footer.about")}</a> ·
    <a href="/privacy">{t("footer.privacy")}</a> ·
    <a href={REPOSITORY} rel="external">GitHub</a>
  </p>
</footer>

<style>
  :global(body) {
    margin: 0;
  }
  :global(*) {
    box-sizing: border-box;
  }
  :global(main) {
    overflow-wrap: break-word;
  }
  :global(.soft) {
    color: var(--ink-soft);
    font-size: var(--text-s);
  }
  :global(.empty) {
    border: 1px dashed var(--rule);
    border-radius: var(--radius);
    padding: var(--space-3);
    background: var(--paper-raised);
  }
  :global(ul.rows) {
    list-style: none;
    padding: 0;
    margin: 0;
  }
  :global(ul.rows > li) {
    border-top: 1px solid var(--rule);
    padding: var(--space-3) 0;
  }
  :global(ul.rows > li.empty) {
    padding-inline: var(--space-3);
  }
  :global(.scroll-x) {
    overflow-x: auto;
  }
  :global(table) {
    border-collapse: collapse;
    width: 100%;
    font-size: var(--text-s);
  }
  :global(th),
  :global(td) {
    text-align: left;
    vertical-align: top;
    padding: var(--space-2) var(--space-2) var(--space-2) 0;
    border-bottom: 1px solid var(--rule);
  }
  :global(form.stack) {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    align-items: flex-start;
    max-width: 28rem;
  }
  :global(form.stack label) {
    display: flex;
    flex-direction: column;
    width: 100%;
    font-size: var(--text-s);
  }
  :global(form.stack label.check) {
    flex-direction: row;
    gap: var(--space-2);
    align-items: center;
  }
  :global(button:disabled),
  :global(fieldset:disabled button) {
    cursor: not-allowed;
    opacity: 0.55;
  }
  :global(fieldset.plain) {
    border: 0;
    padding: 0;
    margin: 0;
    min-width: 0;
  }

  .skip {
    position: absolute;
    left: -999px;
  }
  .skip:focus {
    left: var(--space-2);
    top: var(--space-2);
    background: var(--paper-raised);
    z-index: 10;
  }
  header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-1) var(--space-4);
    padding: var(--space-2) var(--space-4);
    background: var(--paper-raised);
    border-bottom: 1px solid var(--rule);
  }
  .name {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    font-family: var(--font-title);
    font-style: italic;
    font-size: 1.5rem;
    text-decoration: none;
    color: var(--ink);
  }
  .name img {
    border: 1px solid var(--rule);
    border-radius: 50%;
  }
  nav {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-1);
    font-size: 0.9375rem;
  }
  nav a {
    padding: var(--space-1) 0.625rem;
    border-radius: var(--radius);
    color: var(--ink-soft);
    text-decoration: none;
  }
  nav a:hover {
    color: var(--ink);
    background: var(--paper-sunk);
  }
  .who {
    max-width: 16rem;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  nav a[aria-current] {
    color: var(--ink);
    box-shadow: inset 0 -2px var(--link);
    border-radius: var(--radius) var(--radius) 0 0;
  }
  nav a.button {
    margin-left: var(--space-2);
    padding-inline: var(--space-3);
    border-radius: var(--radius);
    box-shadow: none;
    color: var(--paper);
    background: var(--link);
  }
  nav a.button:hover {
    background: var(--link-hover);
  }
  main {
    max-width: 72rem;
    margin: 0 auto;
    padding: var(--space-3) var(--space-4) var(--space-5);
    min-height: 60vh;
  }
  main.roomy {
    max-width: 90rem;
    padding-top: var(--space-2);
  }
  main.wide {
    max-width: none;
    padding: 0 0 var(--space-5);
  }
  footer {
    border-top: 1px solid var(--rule);
    padding: var(--space-3) var(--space-4) var(--space-5);
    font-size: var(--text-s);
    color: var(--ink-soft);
  }
  footer p {
    margin: var(--space-1) 0;
  }
  @media (max-width: 500px) {
    header,
    footer {
      padding-inline: var(--space-3);
    }
    main:not(.wide) {
      padding-inline: var(--space-3);
    }
    nav {
      margin-inline: -0.625rem;
    }
  }
</style>
