<script lang="ts">
  // A globe with pale land from Natural Earth (world-atlas) and HTML circles with counts.
  // Everything is bundled: no tile server, no outside fonts.
  import { onMount } from "svelte";
  import { feature, mesh } from "topojson-client";
  import type { Map as MapLibre, Marker } from "maplibre-gl";
  import "maplibre-gl/dist/maplibre-gl.css";
  // The worker is bundled with the site, so it never comes from elsewhere.
  import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
  import { count, t } from "./text.ts";
  import { placeUrl } from "./urls.ts";

  type Point = {
    id: string;
    name: string;
    label: string;
    country: string | null;
    lat: number | null;
    lon: number | null;
    entries: number;
    documents: number;
    decades: Record<number, number>;
  };
  let { points }: { points: Point[] } = $props();

  // world-atlas joins shapes across the date line. Keeping longitudes continuous stops lines right around the globe.
  function unwrap(ring: [number, number][]) {
    let shift = 0;
    const out = ring.map(([x, y], i): [number, number] => {
      const step = i ? x - ring[i - 1]![0] : 0;
      if (step > 180) shift -= 360;
      else if (step < -180) shift += 360;
      return [x + shift, y];
    });
    // A ring around a pole no longer closes, so close it over the pole.
    if (shift) {
      const [x, y] = out[0]!;
      const pole = y < 0 ? -90 : 90;
      out.push([out.at(-1)![0], pole], [x, pole], [x, y]);
    }
    return out;
  }
  function unwrapped(shape: any): any {
    if (shape.type === "FeatureCollection")
      return { ...shape, features: shape.features.map(unwrapped) };
    if (shape.type === "Feature")
      return { ...shape, geometry: unwrapped(shape.geometry) };
    if (shape.type === "GeometryCollection")
      return { ...shape, geometries: shape.geometries.map(unwrapped) };
    if (shape.type === "Polygon")
      return { ...shape, coordinates: shape.coordinates.map(unwrap) };
    if (shape.type === "MultiPolygon")
      return {
        ...shape,
        coordinates: shape.coordinates.map((p: any) => p.map(unwrap)),
      };
    return shape;
  }
  // Border lines only need cutting where they jump.
  function cut(line: any) {
    const parts: [number, number][][] = [];
    for (const points of line.coordinates as [number, number][][]) {
      let part: [number, number][] = [];
      for (const p of points) {
        if (part.length && Math.abs(p[0] - part.at(-1)![0]) > 180) {
          parts.push(part);
          part = [];
        }
        part.push(p);
      }
      parts.push(part);
    }
    return {
      type: "MultiLineString" as const,
      coordinates: parts.filter((p) => p.length > 1),
    };
  }

  const decades = $derived(
    [
      ...new Set(points.flatMap((p) => Object.keys(p.decades).map(Number))),
    ].sort((a, b) => a - b),
  );
  let all = $state(true);
  let chosen = $state<number>();
  const decade = $derived(
    chosen ?? decades[Math.floor(decades.length / 2)] ?? 1900,
  );

  type Spot = { name: string; href: string; at: [number, number]; n: number };
  const spots = $derived<Spot[]>(
    points.flatMap((p) => {
      const n = all ? p.entries : (p.decades[decade] ?? 0);
      // A place known only from documents still gets a circle, with 0.
      if (p.lat === null || p.lon === null || (!all && !n)) return [];
      return [
        {
          name: p.label,
          href: placeUrl(p.name, p.country),
          at: [p.lon, p.lat] as [number, number],
          n,
        },
      ];
    }),
  );
  const unlocated = $derived(
    points.filter((p) => p.lat === null || p.lon === null).length,
  );
  const shown = $derived(spots.reduce((a, s) => a + s.n, 0));

  let box: HTMLDivElement;
  let map = $state.raw<MapLibre>();
  let lib: typeof import("maplibre-gl") | undefined;
  let failed = $state(false);
  let markers: Marker[] = [];

  function draw() {
    if (!map || !lib) return;
    markers.forEach((m) => m.remove());
    // Merge circles that would overlap on screen.
    const groups: { x: number; y: number; spots: Spot[] }[] = [];
    for (const s of [...spots].sort((a, b) => b.n - a.n)) {
      const { x, y } = map.project(s.at);
      const near =
        map.getZoom() < 9
          ? groups.find(
              (g) =>
                Math.hypot(g.x - x, g.y - y) <
                (box.clientWidth < 600 ? 62 : 64),
            )
          : undefined;
      if (near) near.spots.push(s);
      else groups.push({ x, y, spots: [s] });
    }
    markers = groups.map((g) => {
      const [first] = g.spots;
      const single = g.spots.length === 1;
      const n = g.spots.reduce((a, s) => a + s.n, 0);
      const places = g.spots.length;
      const name = single ? first!.name : count("map.places", places);
      const el = document.createElement(single ? "a" : "button");
      el.className = "spot";
      if (el instanceof HTMLAnchorElement) el.href = first!.href;
      else {
        el.type = "button";
        el.onclick = () => {
          const bounds = new lib!.LngLatBounds();
          g.spots.forEach((s) => bounds.extend(s.at));
          map!.fitBounds(bounds, {
            padding: 80,
            maxZoom: Math.min(10, map!.getZoom() + 4),
          });
        };
      }
      el.setAttribute("aria-label", `${name}: ${count("count.entries", n)}`);
      const circle = document.createElement("span");
      circle.className = "circle";
      const size = Math.min(72, 30 + Math.log10(n + 1) * 12);
      circle.style.width = circle.style.height = `${size}px`;
      circle.textContent = n >= 10000 ? `${Math.round(n / 1000)}k` : String(n);
      const label = document.createElement("span");
      label.className = "label";
      label.textContent = name;
      el.append(circle, label);
      return new lib!.Marker({ element: el, opacityWhenCovered: "0" })
        .setLngLat(first!.at)
        .addTo(map!);
    });
  }

  $effect(() => {
    void spots;
    draw();
  });

  onMount(() => {
    let gone = false;
    const css = getComputedStyle(document.documentElement);
    const colour = (name: string) => css.getPropertyValue(name).trim();
    const dark = matchMedia("(prefers-color-scheme: dark)");
    const recolour = () => {
      map?.setPaintProperty("sea", "background-color", colour("--sea"));
      map?.setPaintProperty("land", "fill-color", colour("--paper-raised"));
      map?.setPaintProperty("coast", "line-color", colour("--coast"));
      map?.setPaintProperty("borders", "line-color", colour("--rule"));
    };
    dark.addEventListener("change", recolour);
    (async () => {
      const [maplibre, atlas] = await Promise.all([
        import("maplibre-gl"),
        import("world-atlas/countries-50m.json"),
      ]);
      if (gone) return;
      lib = maplibre;
      maplibre.setWorkerUrl(workerUrl);
      const world = atlas.default as any;
      const narrow = box.clientWidth < 600;
      const m = new maplibre.Map({
        container: box,
        center: narrow ? [0, 50] : [-20, 48],
        zoom: narrow ? 1.4 : 1.9,
        maxZoom: 11,
        attributionControl: false,
        dragRotate: false,
        pitchWithRotate: false,
        style: {
          version: 8,
          projection: { type: "globe" },
          sources: {
            land: {
              type: "geojson",
              data: unwrapped(feature(world, world.objects.land)),
            },
            borders: {
              type: "geojson",
              data: cut(
                mesh(world, world.objects.countries, (a, b) => a !== b),
              ),
            },
          },
          layers: [
            {
              id: "sea",
              type: "background",
              paint: { "background-color": colour("--sea") },
            },
            {
              id: "land",
              type: "fill",
              source: "land",
              paint: { "fill-color": colour("--paper-raised") },
            },
            {
              id: "coast",
              type: "line",
              source: "land",
              paint: { "line-color": colour("--coast"), "line-width": 0.7 },
            },
            {
              id: "borders",
              type: "line",
              source: "borders",
              paint: { "line-color": colour("--rule"), "line-width": 0.8 },
            },
          ],
        },
      });
      m.touchZoomRotate.disableRotation();
      m.keyboard.disableRotation();
      m.addControl(
        new maplibre.NavigationControl({ showCompass: false }),
        "top-right",
      );
      m.on("moveend", draw);
      m.once("load", () => (map = m));
    })().catch(() => (failed = true));
    return () => {
      gone = true;
      dark.removeEventListener("change", recolour);
      map?.remove();
    };
  });
</script>

<div class="map" bind:this={box} role="region" aria-label={t("map.label")}>
  {#if failed}<p class="failed">{t("map.failed")}</p>{/if}
</div>

<div class="controls">
  {#if decades.length}
    <label>
      <span
        >{all
          ? t("map.allYears")
          : t("map.decade", { from: decade, to: decade + 9 })}</span
      >
      <input
        type="range"
        min={decades[0]}
        max={decades.at(-1)}
        step="10"
        value={decade}
        aria-valuetext={`${decade}–${decade + 9}`}
        oninput={(e) => {
          chosen = Number(e.currentTarget.value);
          all = false;
        }}
      />
    </label>
    <button type="button" aria-pressed={all} onclick={() => (all = true)}
      >{t("map.allButton")}</button
    >
  {/if}
  <p role="status">{count("count.entries", shown)}</p>
</div>
<p class="note">
  {#if unlocated}{count("map.unlocated", unlocated)}{/if}
  {t("map.credit")}
</p>

<style>
  .map {
    position: relative;
    height: min(70vh, 46rem);
    min-height: 22rem;
    background: var(--paper-sunk);
  }
  @media (max-width: 600px) {
    .map {
      height: 60vh;
    }
  }
  .failed {
    padding: var(--space-4);
  }
  .map :global(.spot) {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    border: 0;
    background: none;
    padding: 0;
    text-decoration: none;
    cursor: pointer;
    width: 9.5rem;
  }
  .map :global(.spot .circle) {
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: var(--ink);
    color: var(--paper);
    font: 600 var(--text-s) var(--font-data);
    border: 2px solid var(--paper);
  }
  .map :global(.spot .label) {
    font: var(--text-s) / 1.2 var(--font-data);
    color: var(--ink);
    background: color-mix(in srgb, var(--paper-raised) 85%, transparent);
    border-radius: var(--radius);
    padding: 0 0.3em;
    text-align: center;
  }
  .map :global(.spot:focus-visible) {
    outline: none;
  }
  .map :global(.spot:focus-visible .circle) {
    outline: 3px solid var(--focus);
    outline-offset: 2px;
  }
  .controls {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2) var(--space-4);
    padding: var(--space-2) var(--space-4);
    background: var(--paper-sunk);
  }
  label {
    display: flex;
    flex: 1 1 18rem;
    align-items: center;
    gap: var(--space-3);
    max-width: 34rem;
  }
  label span {
    min-width: 6.5rem;
  }
  input[type="range"] {
    flex: 1;
    min-width: 0;
    accent-color: var(--ink);
    border: 0;
    background: none;
  }
  button[aria-pressed="true"] {
    background: var(--ink);
    color: var(--paper);
  }
  .controls p {
    margin: 0;
    font-size: var(--text-s);
  }
  .note {
    margin: var(--space-1) var(--space-4);
    font-size: var(--text-s);
    color: var(--ink-soft);
  }
</style>
