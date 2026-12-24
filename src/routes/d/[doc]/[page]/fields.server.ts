// Every field on a page with its status. api.ts only returns fields for one person at a time.
import { statusOf } from "#lib/server/api.ts";
import { NAME_FIELDS } from "#lib/server/db.ts";

export type Verdict = {
  uri: string;
  subject: string;
  decision: string;
  field?: string;
  value?: string;
  by?: { kind: string; name?: string };
  checkedScan?: boolean;
};
export type Reading = { value: string; reader: string; model?: string };
export type Field = {
  field: string;
  value: string;
  status: string;
  fixed: boolean;
  also: { value: string; readers: string[] }[];
  /** The words on the page, for dates. */
  written?: string;
};

/** `verdicts` are those about this person or entry. Returns nothing for a field that was rejected. */
export function field(
  name: string,
  values: Reading[],
  verdicts: Verdict[],
  nameStatus?: string,
): Field | undefined {
  const isName = name === "name";
  const only = verdicts.filter((v) => v.field === name);
  if (
    only
      .filter((v) => v.decision === "reject" || v.decision === "confirm")
      .at(-1)?.decision === "reject"
  )
    return;
  const about = verdicts.filter(
    (v) =>
      !v.field || v.field === name || (isName && NAME_FIELDS.includes(v.field)),
  );
  const fixes = about.filter(
    (v) => v.decision === "fix" && v.value && (isName || v.field === name),
  );
  const fix =
    fixes.filter((v) => v.by?.kind === "person").at(-1) ?? fixes.at(-1);
  if (!values.length && !fix) return;
  const counts = Map.groupBy(values, (v) => v.value);
  const common =
    [...counts].sort((a, b) => b[1].length - a[1].length)[0]?.[0] ?? "";
  const part = isName && fix?.field && fix.field !== "name";
  const value =
    fix && !part
      ? fix.value!
      : part
        ? `${common} (${fix!.field}: ${fix!.value})`
        : common;
  return {
    field: name,
    value,
    status:
      nameStatus ??
      statusOf(
        values,
        isName
          ? about
          : about.filter((v) => v.decision !== "fix" || v.field === name),
        false,
      ),
    fixed: !!fix,
    also: [...counts]
      .filter(([v]) => v !== value && !(part && v === common))
      .map(([v, found]) => ({
        value: v,
        readers: [...new Set(found.map((f) => f.reader))],
      })),
  };
}
