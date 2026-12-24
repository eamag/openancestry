// Plain HTML forms that write through api.ts, for people who are signed in.
import { fail, type RequestEvent } from "@sveltejs/kit";
import { env } from "cloudflare:workers";
import * as api from "#lib/server/api.ts";
import type { Author } from "#lib/server/author.ts";
import { browserWriter } from "#lib/server/http.ts";
import { t } from "#lib/components/text.ts";

export type Fields = (name: string) => string;
type Result = { done: string; warnings?: string[] };

/** Wraps one form action: checks access, reads the fields, and turns errors into a message. */
export function action(
  work: (db: D1Database, field: Fields, author?: Author) => Promise<Result>,
) {
  return async ({ request }: RequestEvent) => {
    const data = await request.formData();
    const field: Fields = (name) => String(data.get(name) ?? "").trim();
    try {
      const writer = await browserWriter(request);
      if (!writer) return fail(403, { error: t("form.off") });
      return await work(env.DB, field, writer.author);
    } catch (e) {
      if (e instanceof api.ApiError)
        return fail(e.status, { error: e.message });
      console.error("form failed", e instanceof Error ? e.name : "error");
      return fail(500, { error: t("form.server") });
    }
  };
}

const review = (decision: string, done: () => string) =>
  action(async (db, field, author) => {
    const result = await api.review(
      db,
      {
        subject: field("subject"),
        decision,
        by: "person",
        field: field("field") || undefined,
        value: field("value") || undefined,
        reason: field("reason") || undefined,
        note: field("note") || undefined,
        checkedScan:
          decision === "may-be-alive"
            ? undefined
            : field("checkedScan") === "on",
      },
      author,
    );
    return { done: done(), warnings: result.warnings };
  });

/** A mention address, typed or pasted as the address of a person's page. */
function mention(text: string) {
  const at = text.indexOf("/p/");
  try {
    return at < 0
      ? text
      : decodeURIComponent(text.slice(at + 3).split(/[?#]/)[0]!);
  } catch {
    return text;
  }
}

export const pageActions = {
  confirm: review("confirm", () => t("done.confirm")),
  fix: review("fix", () => t("done.fix")),
  reject: review("reject", () => t("done.reject")),
  report: review("may-be-alive", () => t("done.report")),
  same: action(async (db, field, author) => {
    const result = await api.publish(
      db,
      {
        session: `web-${crypto.randomUUID()}`,
        records: [
          {
            $type: "org.openancestry.link",
            a: field("subject"),
            b: mention(field("other")),
            relation: field("relation") || "same",
            because: field("because"),
            by: { kind: "person" },
          },
        ],
      },
      author,
    );
    const first = result.results[0]!;
    if (!first.ok) throw new api.ApiError(first.errors!.join(" "));
    return { done: t("done.same"), warnings: first.warnings };
  }),
};
