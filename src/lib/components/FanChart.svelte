<script lang="ts">
  import {
    CENTRE_RADIUS,
    fanDepth,
    fanSlices,
    outerRadius,
    point,
    slicePath,
    sliceText,
    textWidth,
    type FanPerson,
    type FanSlice,
  } from "../fan.ts";
  import { t } from "./text.ts";

  let {
    person,
    href,
    prompt,
    half = false,
  }: {
    person: FanPerson;
    href: (person: FanPerson) => string;
    /** Prompt for the unknown father or mother of `child`. */
    prompt: (child: FanPerson, parent: "father" | "mother") => string;
    half?: boolean;
  } = $props();

  const uid = $props.id();
  const PHONE_RINGS = 3;
  const PAD = 6;
  const LINES = ["parent", "tan", "green", "blue", "pink"];
  const STATUS = {
    confirmed: t("fan.confirmed").toLowerCase(),
    unconfirmed: t("fan.unconfirmed").toLowerCase(),
    disputed: t("fan.disputed").toLowerCase(),
  };

  function chart(rings: number, id: string) {
    const slices = fanSlices(person, { half, rings });
    const depth = fanDepth(slices);
    const R = outerRadius(depth);
    const box = {
      x: -R - PAD,
      y: -R - PAD,
      w: 2 * (R + PAD),
      h: (half ? R + CENTRE_RADIUS : 2 * R) + 2 * PAD,
    };
    return {
      id,
      depth,
      box,
      slices: slices.map((s) => ({
        ...s,
        at: middle(s),
        text: sliceText(s),
        tip: tip(s, box),
      })),
    };
  }

  const middle = (s: FanSlice): [number, number] =>
    s.ring
      ? point(
          (outerRadius(s.ring - 1) + outerRadius(s.ring)) / 2,
          (s.from + s.to) / 2,
        )
      : [0, 0];

  const full = $derived(chart(5, `${uid}-all`));
  // A second, shallower chart for narrow screens, where five rings cannot be read.
  const near = $derived(
    full.depth > PHONE_RINGS ? chart(PHONE_RINGS, `${uid}-near`) : undefined,
  );
  const charts = $derived(near ? [full, near] : [full]);
  const unknown = $derived(full.slices.filter((s) => !s.person));

  function label(s: FanSlice) {
    const who = s.relation
      ? `${s.relation[0].toUpperCase()}${s.relation.slice(1)}: `
      : "";
    if (!s.person)
      return `${who}unknown. Copy a prompt to search for the ${s.parent} of ${s.child.name}`;
    return `${who}${[s.person.name, s.person.years, STATUS[s.person.status]].filter(Boolean).join(", ")}`;
  }

  /** Break a long tooltip line at spaces. */
  function wrap(text: string, width: number, size: number) {
    const lines = [""];
    for (const word of text.split(/\s+/)) {
      const last = lines[lines.length - 1];
      if (last && textWidth(`${last} ${word}`, size) > width) lines.push(word);
      else lines[lines.length - 1] = last ? `${last} ${word}` : word;
    }
    return lines;
  }

  function tip(
    s: FanSlice,
    box: { x: number; y: number; w: number; h: number },
  ) {
    const size = 15;
    const max = Math.min(300, box.w - 24);
    const name = s.person ? s.person.name : `Unknown ${s.relation}`;
    const rest = s.person
      ? [s.person.years, STATUS[s.person.status]]
      : ["Press to copy a search prompt"];
    const lines = [name, ...rest.filter((t): t is string => !!t)].flatMap((t) =>
      wrap(t, max, size),
    );
    const w = Math.min(
      box.w,
      Math.max(...lines.map((t) => textWidth(t, size))) + 20,
    );
    const h = lines.length * 20 + 10;
    const [px, py] = middle(s);
    const clamp = (v: number, lo: number, hi: number) =>
      Math.max(lo, Math.min(v, hi));
    // Above or below the slice, so the slice itself stays visible.
    const y = py - h - 24 >= box.y ? py - h - 24 : py + 24;
    return {
      lines,
      w,
      h,
      x: clamp(px - w / 2, box.x, box.x + box.w - w),
      y: clamp(y, box.y, box.y + box.h - h),
    };
  }

  // The tooltip is drawn last so it lies on top; these rules tie it to its slice without JavaScript.
  const tipRules = $derived(
    charts
      .flatMap((c) =>
        c.slices.map(
          (s) =>
            `#${c.id}:has([data-k="${s.key}"]:hover,[data-k="${s.key}"]:focus-visible) [data-tip="${s.key}"]{display:inline}`,
        ),
      )
      .join(""),
  );

  let message = $state("");
  let manual = $state("");

  async function copy(s: FanSlice) {
    const text = prompt(s.child, s.parent!);
    try {
      await navigator.clipboard.writeText(text);
      message = `Copied the search prompt for the ${s.parent} of ${s.child.name}.`;
      manual = "";
    } catch {
      message = "Could not copy. Select the prompt below and copy it.";
      manual = text;
    }
  }

  function key(event: KeyboardEvent, s: FanSlice) {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    copy(s);
  }
</script>

<svelte:head>
  {@html `<style>${tipRules}</style>`}
</svelte:head>

<div class={["fan", { two: near }]}>
  {#if near}
    <label class="all"
      ><input type="checkbox" /> Show all generations (scroll sideways)</label
    >
  {/if}

  {#each charts as c (c.id)}
    <div class={["scroll", c === near ? "near" : "full"]}>
      <svg
        id={c.id}
        viewBox="{c.box.x} {c.box.y} {c.box.w} {c.box.h}"
        style:max-width="{c.box.w}px"
        style:--natural="{c.box.w}px"
        role="group"
        aria-label="Ancestors of {person.name}"
      >
        <defs>
          {#each LINES as line (line)}
            <pattern
              id="{c.id}-{line}"
              patternUnits="userSpaceOnUse"
              width="12"
              height="12"
              patternTransform="rotate(45)"
            >
              <rect
                width="12"
                height="12"
                style="fill: color-mix(in srgb, var(--line-{line}) 45%, var(--paper))"
              />
              <rect width="5" height="12" style="fill: var(--line-{line})" />
            </pattern>
          {/each}
          <pattern
            id="{c.id}-centre"
            patternUnits="userSpaceOnUse"
            width="12"
            height="12"
            patternTransform="rotate(45)"
          >
            <rect width="12" height="12" style="fill: var(--paper-raised)" />
            <rect width="5" height="12" style="fill: var(--line-parent)" />
          </pattern>
        </defs>

        {#each c.slices as s (s.key)}
          {#if s.person}
            <a
              href={href(s.person)}
              data-k={s.key}
              aria-label={label(s)}
              class="slice {s.person.status} {s.line} r{s.ring}"
            >
              <path
                class="shape"
                d={slicePath(s)}
                style:fill={s.person.status === "disputed"
                  ? `url(#${c.id}-${s.line})`
                  : null}
              />
              {#if s.person.status === "unconfirmed"}
                <path class="outline" d={slicePath(s, 3.5)} />
              {/if}
              <path class="ring" d={slicePath(s, 2)} />
              <g aria-hidden="true">
                {#each s.text as t, i (i)}
                  {#if t.kind === "arc"}
                    <path id="{c.id}-{s.key}-{i}" d={t.d} fill="none" />
                    <text class={{ years: t.years }} font-size={t.size}>
                      <textPath href="#{c.id}-{s.key}-{i}" startOffset="50%"
                        >{t.text}</textPath
                      >
                    </text>
                  {:else}
                    <text
                      class={{ years: t.years }}
                      font-size={t.size}
                      transform="rotate({t.rotate})"
                      x={t.x}
                      y={t.y}
                      dy="0.35em">{t.text}</text
                    >
                  {/if}
                {/each}
              </g>
            </a>
          {:else}
            <g
              class="slice unknown r{s.ring}"
              data-k={s.key}
              role="button"
              tabindex="0"
              aria-label={label(s)}
              onclick={() => copy(s)}
              onkeydown={(e) => key(e, s)}
            >
              <path class="shape" d={slicePath(s)} />
              <path class="ring" d={slicePath(s, 2)} />
              <text
                aria-hidden="true"
                class="mark"
                x={s.at[0]}
                y={s.at[1]}
                dy="0.35em">?</text
              >
            </g>
          {/if}
        {/each}

        <g aria-hidden="true">
          {#each c.slices as s (s.key)}
            <g class="tip" data-tip={s.key}>
              <rect
                x={s.tip.x}
                y={s.tip.y}
                width={s.tip.w}
                height={s.tip.h}
                rx="5"
              />
              {#each s.tip.lines as line, i (i)}
                <text x={s.tip.x + s.tip.w / 2} y={s.tip.y + 20 + i * 20}
                  >{line}</text
                >
              {/each}
            </g>
          {/each}
        </g>
      </svg>
    </div>
  {/each}

  <p class="said" role="status">{message}</p>
  {#if manual}
    <textarea readonly rows="4" aria-label="Search prompt">{manual}</textarea>
  {/if}

  <ul class="legend" aria-label="Key">
    <li><span class="key confirmed"></span>{t("fan.confirmed")}</li>
    <li><span class="key unconfirmed"></span>{t("fan.unconfirmed")}</li>
    <li><span class="key disputed"></span>{t("fan.disputed")}</li>
    <li>
      <span class="key unknown">?</span>Unknown: press to copy a search prompt
    </li>
  </ul>

  {#if unknown.length}
    <noscript>
      <details>
        <summary>Search prompts for unknown ancestors</summary>
        <ul>
          {#each unknown as s (s.key)}
            <li>{prompt(s.child, s.parent!)}</li>
          {/each}
        </ul>
      </details>
    </noscript>
  {/if}
</div>

<style>
  .fan {
    container-type: inline-size;
    font-family: var(--font-data);
    color: var(--ink);
  }
  svg {
    display: block;
    width: 100%;
    height: auto;
    margin: 0 auto;
  }
  .near,
  .all {
    display: none;
  }
  @container (max-width: 640px) {
    .two .near {
      display: block;
    }
    .two .full {
      display: none;
    }
    .two .all {
      display: block;
      margin-bottom: var(--space-2);
      font-size: var(--text-s);
    }
    .two:has(.all input:checked) .near {
      display: none;
    }
    .two:has(.all input:checked) .full {
      display: block;
      overflow-x: auto;
    }
    .two:has(.all input:checked) .full svg {
      min-width: calc(var(--natural) * 0.8);
    }
  }

  .slice {
    cursor: pointer;
    outline: none;
    --line: var(--line-parent);
    --strength: 100%;
  }
  .tan {
    --line: var(--line-tan);
  }
  .green {
    --line: var(--line-green);
  }
  .blue {
    --line: var(--line-blue);
  }
  .pink {
    --line: var(--line-pink);
  }
  /* slightly lighter with each ring */
  .r3 {
    --strength: 88%;
  }
  .r4 {
    --strength: 76%;
  }
  .r5 {
    --strength: 66%;
  }
  .shape {
    fill: color-mix(in srgb, var(--line) var(--strength), var(--paper));
    stroke: var(--paper);
    stroke-width: 2;
  }
  .unconfirmed .shape {
    fill: color-mix(
      in srgb,
      var(--line) calc(var(--strength) * 0.4),
      var(--paper)
    );
  }
  .centre .shape {
    fill: var(--paper-sunk);
  }
  .centre.unconfirmed .shape {
    fill: var(--paper-raised);
  }
  .outline {
    fill: none;
    stroke: var(--ink-soft);
    stroke-width: 1;
  }
  .unknown .shape {
    fill: var(--paper);
    stroke: var(--ink-soft);
    stroke-width: 1;
    stroke-dasharray: 3 3;
  }
  .ring {
    fill: none;
    stroke: none;
    stroke-width: 3;
  }
  .slice:hover .ring {
    stroke: var(--ink-soft);
    stroke-width: 1.5;
  }
  .slice:focus-visible .ring {
    stroke: var(--focus);
    stroke-width: 3.5;
  }

  text {
    fill: var(--ink);
    text-anchor: middle;
    font-family: var(--font-data);
  }
  /* a halo keeps text readable on stripes */
  .disputed text {
    paint-order: stroke;
    stroke: color-mix(in srgb, var(--line) 45%, var(--paper));
    stroke-width: 4;
    stroke-linejoin: round;
  }
  .centre.disputed text {
    stroke: var(--paper-raised);
  }
  .mark {
    fill: var(--ink-soft);
    font-family: var(--font-title);
    font-style: italic;
    font-size: 22px;
  }
  .r5 .mark {
    font-size: 18px;
  }

  .tip {
    display: none;
    pointer-events: none;
  }
  .tip rect {
    fill: var(--ink);
  }
  .tip text {
    fill: var(--paper);
    font-size: 15px;
  }

  .said {
    min-height: 1.5em;
    margin: var(--space-2) 0;
    text-align: center;
    font-size: var(--text-s);
  }
  textarea {
    width: 100%;
    box-sizing: border-box;
  }
  .legend {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: var(--space-2) var(--space-3);
    margin: 0;
    padding: 0;
    list-style: none;
    font-size: var(--text-s);
    color: var(--ink-soft);
  }
  .legend li {
    display: flex;
    align-items: center;
    gap: var(--space-1);
  }
  .key {
    display: inline-block;
    width: 1.1rem;
    height: 1.1rem;
    box-sizing: border-box;
    text-align: center;
    line-height: 1rem;
    font-family: var(--font-title);
    font-style: italic;
  }
  .key.confirmed {
    background: var(--line-parent);
  }
  .key.unconfirmed {
    background: color-mix(in srgb, var(--line-parent) 40%, var(--paper));
    border: 3px double var(--ink-soft);
  }
  .key.disputed {
    background: repeating-linear-gradient(
      45deg,
      var(--line-parent) 0 3px,
      var(--paper) 3px 6px
    );
  }
  .key.unknown {
    border: 1px dashed var(--ink-soft);
  }
</style>
