const day = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const month = new Intl.DateTimeFormat("en-GB", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

/** "3 Apr 1875" from 1875-04-03. Anything else is shown as it is. */
export function showDate(value: string): string {
  const [, y, m, d] = /^(\d{4})-(\d\d)(?:-(\d\d))?$/.exec(value) ?? [];
  if (!y) return value;
  const date = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d ?? 1)));
  return Number.isNaN(date.getTime()) ? value : (d ? day : month).format(date);
}

/** The words on the page, unless they are only the same date in figures. */
export function written(
  asWritten: string | undefined,
  iso: string | undefined,
): string | undefined {
  if (!asWritten || !iso || asWritten === iso) return;
  const [, a, sign, b, y] =
    /^(\d{1,2})([-./ ])(\d{1,2})[-./ ](\d{4})$/.exec(asWritten.trim()) ?? [];
  // Day first, or month first where it is written with slashes, as in the United States.
  const same = (month: string, day: string) =>
    `${y}-${month.padStart(2, "0")}-${day.padStart(2, "0")}` === iso;
  if (y && (same(b!, a!) || (sign === "/" && same(a!, b!)))) return;
  return asWritten;
}
