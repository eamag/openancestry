import { error } from "@sveltejs/kit";
import * as api from "#lib/server/api.ts";
import { t } from "#lib/components/text.ts";
import { action } from "../../forms.server.ts";
import * as site from "#lib/server/site.ts";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ params, parent }) => {
  const run = await site.run(params.session);
  if (!run) error(404, "Nothing was published in that session.");
  const { person } = await parent();
  const mine = !!person && run.author === person.did;
  // Runs of other people can't be undone, only rejected record by record.
  return { run, mine, mayUndo: person ? mine : !run.author };
};

export const actions: Actions = {
  undo: action(async (db, field, author) => {
    const result = await api.undo(db, { session: field("session") }, author);
    return { done: t(result.hidden ? "done.undone" : "done.restored") };
  }),
  delete: action(async (db, field, author) => {
    if (field("sure") !== "on") throw new api.ApiError(t("run.sure"));
    await api.undo(db, { session: field("session"), delete: true }, author);
    return { done: t("done.deleted") };
  }),
};
