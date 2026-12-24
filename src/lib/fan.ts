// The ancestor fan chart as pure functions: people in, slices and fitted text out.
// Angles are in degrees, 0 is straight up, clockwise is positive.

export type FanStatus = "confirmed" | "unconfirmed" | "disputed";

export type FanPerson = {
  id: string;
  name: string;
  years?: string;
  status: FanStatus;
  father?: FanPerson;
  mother?: FanPerson;
};

export type FanLine = "centre" | "parent" | "tan" | "green" | "blue" | "pink";

export type FanSlice = {
  key: number; // Ahnentafel number: 1 is the centre, 2n the father, 2n+1 the mother
  ring: number;
  from: number;
  to: number;
  line: FanLine;
  relation: string; // "father's mother"
  person?: FanPerson; // missing for an unknown ancestor
  child: FanPerson; // whose parent this slice is (the person itself at the centre)
  parent?: "father" | "mother";
};

export type FanText =
  | { kind: "arc"; text: string; d: string; size: number; years: boolean }
  | {
      kind: "straight";
      text: string;
      x: number;
      y: number;
      rotate: number;
      size: number;
      years: boolean;
    };

export const MAX_RINGS = 5;
export const CENTRE_RADIUS = 72;
const RING_WIDTH = [0, 74, 62, 66, 108, 112];
const FONT = [19, 19, 17, 15, 13.5, 13];
const LINES: FanLine[] = ["tan", "green", "blue", "pink"];
const LEADING = 1.18;

export const outerRadius = (ring: number) =>
  CENTRE_RADIUS + RING_WIDTH.slice(1, ring + 1).reduce((a, b) => a + b, 0);
export const innerRadius = (ring: number) =>
  ring === 0 ? 0 : outerRadius(ring - 1);

/** Slices for the centre and every ancestor up to `rings`. Nothing lies beyond an unknown slice. */
export function fanSlices(
  root: FanPerson,
  { half = false, rings = MAX_RINGS } = {},
): FanSlice[] {
  const span = half ? 180 : 360;
  const max = Math.min(rings, MAX_RINGS);
  const slices: FanSlice[] = [
    {
      key: 1,
      ring: 0,
      from: -span / 2,
      to: span / 2,
      line: "centre",
      relation: "",
      person: root,
      child: root,
    },
  ];
  for (let i = 0; i < slices.length; i++) {
    const s = slices[i];
    if (!s.person || s.ring >= max) continue;
    const ring = s.ring + 1;
    const width = span / 2 ** ring;
    (["father", "mother"] as const).forEach((parent, side) => {
      const key = s.key * 2 + side;
      const from = -span / 2 + (key - 2 ** ring) * width;
      slices.push({
        key,
        ring,
        from,
        to: from + width,
        line: ring === 1 ? "parent" : LINES[(key >> (ring - 2)) - 4],
        relation: s.relation ? `${s.relation}'s ${parent}` : parent,
        person: s.person![parent],
        child: s.person!,
        parent,
      });
    });
  }
  return slices;
}

export const fanDepth = (slices: FanSlice[]) =>
  Math.max(...slices.map((s) => s.ring));

export function point(r: number, angle: number): [number, number] {
  const a = (angle * Math.PI) / 180;
  return [round(r * Math.sin(a)), round(-r * Math.cos(a))];
}

const round = (n: number) => Math.round(n * 100) / 100;

/** Outline of a slice, optionally pulled inwards by `inset` units. */
export function slicePath(s: FanSlice, inset = 0): string {
  if (s.ring === 0) {
    const r = CENTRE_RADIUS - inset;
    return `M0 ${-r}A${r} ${r} 0 1 1 0 ${r}A${r} ${r} 0 1 1 0 ${-r}Z`;
  }
  const r0 = innerRadius(s.ring) + inset;
  const r1 = outerRadius(s.ring) - inset;
  const trim = (r: number) => (inset / r) * (180 / Math.PI);
  const large = s.to - s.from > 180 ? 1 : 0;
  const [ax, ay] = point(r1, s.from + trim(r1));
  const [bx, by] = point(r1, s.to - trim(r1));
  const [cx, cy] = point(r0, s.to - trim(r0));
  const [dx, dy] = point(r0, s.from + trim(r0));
  return `M${ax} ${ay}A${r1} ${r1} 0 ${large} 1 ${bx} ${by}L${cx} ${cy}A${r0} ${r0} 0 ${large} 0 ${dx} ${dy}Z`;
}

/** A generous guess of the width of a text in a sans-serif font; there is no font to measure on the server. */
export function textWidth(text: string, size: number): number {
  let em = 0;
  for (const c of text) {
    if (/[ .,'’:;|!ijlI]/.test(c)) em += 0.3;
    else if (/[frt()-]/.test(c)) em += 0.42;
    else if (/[mwMWЖШЩЮМжшщюыф@]/.test(c)) em += 0.89;
    else if (/\p{Lu}/u.test(c)) em += 0.69;
    else em += 0.57;
  }
  return em * size;
}

export function ellipsize(text: string, width: number, size: number): string {
  if (textWidth(text, size) <= width) return text;
  const chars = Array.from(text);
  while (chars.length && textWidth(chars.join("") + "…", size) > width)
    chars.pop();
  const cut = chars.join("").replace(/[\s\-.,(]+$/, "");
  return cut ? cut + "…" : "";
}

/**
 * Fit a name, and years if there is room, into at most `widths.length` lines.
 * `widths(n)` gives the room on each line when n lines are used.
 */
function fitLines(
  person: FanPerson,
  size: number,
  maxLines: number,
  widths: (n: number) => number[],
) {
  const words = person.name.trim().split(/\s+/);
  const fits = (t: string, w: number) => textWidth(t, size) <= w;
  const initials =
    words.length > 1
      ? `${words
          .slice(0, -1)
          .map((w) => `${Array.from(w)[0]}.`)
          .join(" ")} ${words.at(-1)}`
      : person.name;

  let name: string[] | undefined;
  if (fits(person.name, widths(1)[0])) name = [person.name];
  else if (maxLines > 1 && words.length > 1) {
    const w = widths(2);
    // The break that keeps both lines whole, else surname alone on the second line.
    let at = words.length - 1;
    while (at > 1 && !fits(words.slice(0, at).join(" "), w[0])) at--;
    if (!fits(words.slice(at).join(" "), w[1])) at = words.length - 1;
    let first = words.slice(0, at).join(" ");
    if (!fits(first, w[0]))
      first = words
        .slice(0, at)
        .map((x) => `${Array.from(x)[0]}.`)
        .join(" ");
    name = [
      ellipsize(first, w[0], size),
      ellipsize(words.slice(at).join(" "), w[1], size),
    ];
  } else name = [ellipsize(initials, widths(1)[0], size)];

  const out = name.map((text) => ({ text, years: false, size }));
  const small = size * 0.88;
  const n = out.length + 1;
  if (person.years && n <= maxLines) {
    const w = widths(n);
    if (
      textWidth(person.years, small) <= w[n - 1] &&
      out.every((l, i) => fits(l.text, w[i]))
    )
      out.push({ text: person.years, years: true, size: small });
  }
  return out.filter((l) => l.text);
}

/** Text of one known slice: horizontal in the centre, curved in rings 1-3, along the radius further out. */
export function sliceText(s: FanSlice): FanText[] {
  if (!s.person) return [];
  const size = FONT[s.ring];
  const gap = size * LEADING;

  if (s.ring === 0) {
    const room = (n: number) =>
      Array.from(
        { length: n },
        (_, i) =>
          2 * Math.sqrt(CENTRE_RADIUS ** 2 - ((i - (n - 1) / 2) * gap) ** 2) -
          14,
      );
    const lines = fitLines(s.person, size, 3, room);
    return lines.map((l, i) => ({
      kind: "straight",
      ...l,
      x: 0,
      y: round((i - (lines.length - 1) / 2) * gap),
      rotate: 0,
    }));
  }

  const r0 = innerRadius(s.ring);
  const r1 = outerRadius(s.ring);
  const rm = (r0 + r1) / 2;
  const mid = (s.from + s.to) / 2;
  const rad = ((s.to - s.from) * Math.PI) / 180;
  // Curved text covers at most this many degrees, or its ends would tip over on the sides.
  const curve = Math.min(s.to - s.from, 100);

  if (s.ring <= 3) {
    const flip = Math.abs(mid) > 90; // lower half: run the arc the other way so text stays upright
    const offset = (i: number, n: number) => (i - (n - 1) / 2) * gap; // downwards on screen
    const radius = (i: number, n: number) =>
      rm + (flip ? offset(i, n) : -offset(i, n));
    const max = Math.max(1, Math.floor((r1 - r0 - 6) / gap));
    const lines = fitLines(s.person, size, max, (n) =>
      Array.from(
        { length: n },
        (_, i) => (radius(i, n) * curve * Math.PI) / 180 - 12,
      ),
    );
    return lines.map((l, i) => {
      const centre = radius(i, lines.length);
      const r = round(flip ? centre + l.size * 0.35 : centre - l.size * 0.35); // baseline
      const reach = curve / 2;
      const [ax, ay] = point(r, flip ? mid + reach : mid - reach);
      const [bx, by] = point(r, flip ? mid - reach : mid + reach);
      return {
        kind: "arc",
        ...l,
        d: `M${ax} ${ay}A${r} ${r} 0 0 ${flip ? 0 : 1} ${bx} ${by}`,
      };
    });
  }

  const room = r1 - r0 - 10;
  const max = Math.max(1, Math.floor(((r0 + 8) * rad - 2) / gap));
  const lines = fitLines(s.person, size, max, (n) => Array(n).fill(room));
  const rotate = mid > 0 ? mid - 90 : mid + 90;
  const along = mid > 0 ? rm : -rm;
  return lines.map((l, i) => ({
    kind: "straight",
    ...l,
    x: round(along),
    y: round((i - (lines.length - 1) / 2) * gap),
    rotate: round(rotate),
  }));
}
