// On a development computer, the terminal says what each page costs: queries and rows read, as D1 bills them.
// Measure here, not on the live database.
import { dev } from "$app/env";

let queries = 0,
  rows = 0;

export function count<T extends { meta: { rows_read?: number } }>(
  answer: T,
  sql: string,
): T {
  queries++;
  rows += answer.meta.rows_read ?? 0;
  if (dev && (answer.meta.rows_read ?? 0) > 10_000)
    console.log(
      `  ${answer.meta.rows_read!.toLocaleString("en")} rows: ${sql.replace(/\s+/g, " ").slice(0, 200)}`,
    );
  return answer;
}

/** Exact only while one page is open at a time. */
export async function costOf<T>(
  path: string,
  make: () => T | Promise<T>,
): Promise<T> {
  const before = [queries, rows, Date.now()] as const;
  const answer = await make();
  if (queries > before[0])
    console.log(
      `${path}: ${queries - before[0]} queries, ${(rows - before[1]).toLocaleString("en")} rows read, ${Date.now() - before[2]} ms`,
    );
  return answer;
}
