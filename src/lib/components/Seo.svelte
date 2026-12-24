<script lang="ts">
  import { page } from "$app/state";
  import { PUBLIC_NAME, PUBLIC_URL } from "#lib/config.ts";

  // What search engines and link previews are told about a page.
  type Props = {
    title: string;
    description?: string;
    /** The one address of this page, if it can be opened at several. */
    path?: string;
    /** For pages with nothing of their own to find. */
    hidden?: boolean;
    /** schema.org facts. */
    facts?: Record<string, unknown>;
  };
  let {
    title,
    description,
    path = page.url.pathname,
    hidden = false,
    facts,
  }: Props = $props();

  const full = $derived(
    title.includes(PUBLIC_NAME) ? title : `${title} · ${PUBLIC_NAME}`,
  );
  const short = $derived(
    description && description.length > 200
      ? `${description.slice(0, 199).replace(/\s+\S*$/, "")}…`
      : description,
  );
  // Names come from records, so "<" must not be able to close the script.
  const json = $derived(
    facts &&
      JSON.stringify({ "@context": "https://schema.org", ...facts }).replace(
        /</g,
        "\\u003c",
      ),
  );
</script>

<svelte:head>
  <title>{full}</title>
  {#if short}<meta name="description" content={short} />{/if}
  {#if hidden}
    <meta name="robots" content="noindex" />
  {:else}
    <link rel="canonical" href={PUBLIC_URL + path} />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content={PUBLIC_NAME} />
    <meta property="og:title" content={title} />
    {#if short}<meta property="og:description" content={short} />{/if}
    <meta property="og:url" content={PUBLIC_URL + path} />
    <meta property="og:image" content="{PUBLIC_URL}/preview.png" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />
  {/if}
  {#if json}{@html `<script type="application/ld+json">${json}</` +
      "script>"}{/if}
</svelte:head>
