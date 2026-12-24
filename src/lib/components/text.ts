// Interface text lives in ../text/en.json. {name} in a text is replaced by a value.
import en from "../text/en.json";

export type TextKey = keyof typeof en;

export function t(
  key: TextKey,
  values: Record<string, string | number> = {},
): string {
  return en[key].replace(/\{(\w+)\}/g, (all, name) =>
    String(values[name] ?? all),
  );
}

/** A text for a value that comes from data. Unknown values are shown as they are. */
export function word(prefix: string, value: string): string {
  return (en as Record<string, string>)[`${prefix}.${value}`] ?? value;
}

/** "1 entry" or "3 entries"; the keys end in .one and .many. */
export const count = (key: string, n: number) =>
  t(`${key}.${n === 1 ? "one" : "many"}` as TextKey, {
    n: n.toLocaleString("en"),
  });

export function countryName(code: string | null | undefined): string {
  if (!code) return "";
  try {
    return (
      new Intl.DisplayNames(["en"], { type: "region" }).of(
        code.toUpperCase(),
      ) ?? code
    );
  } catch {
    return code;
  }
}

export const years = (from?: number | null, to?: number | null) =>
  from && to && from !== to ? `${from}–${to}` : String(from ?? to ?? "");
