// The connector: the same six actions, over stateless Streamable HTTP.
import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import { z } from "zod";
import { PUBLIC_NAME, PUBLIC_URL } from "../config.ts";
import { siteUrl } from "./address.ts";
import * as api from "./api.ts";
import type { Author } from "./author.ts";
import type { Writer } from "./http.ts";

const year = z.number().int().optional();
const s = z.string().optional();

type Run = (
  db: D1Database,
  input: Record<string, unknown>,
  author?: Author,
) => Promise<unknown>;

const TOOLS = {
  search: {
    write: false,
    run: api.search as Run,
    description:
      "Find people, unread documents, searches that found nothing and rejected claims.",
    input: z.object({
      name: s,
      place: s,
      country: s.describe("Two letters, e.g. SE"),
      from: year,
      to: year,
      with: s.describe("A relative's name"),
      since: s.describe("Only things added after this date"),
      text: s.describe(
        "Words in the original text; needs place, document or years",
      ),
      document: s,
      limit: z.number().int().optional(),
    }),
  },
  open: {
    write: false,
    run: api.open as Run,
    description:
      "Show a document, page, entry, person or record by its ID or address.",
    input: z.object({
      id: z.string(),
      comments: z.boolean().optional(),
      offset: z.number().int().optional(),
    }),
  },
  next: {
    write: true,
    run: api.next as Run,
    description:
      "Get pages nobody has read, or where readings disagree, reserved for one hour. Give document and page to choose where to start.",
    input: z.object({
      country: s,
      place: s,
      document: s,
      page: z.number().int().min(1).optional(),
      count: z.number().int().min(1).max(20).optional(),
    }),
  },
  publish: {
    write: true,
    run: api.publish as Run,
    description: `Add records. Publish everything you find that the rules allow, after one yes from the person you work for. Format: ${PUBLIC_URL}/records.md`,
    input: z.object({
      session: z.string(),
      records: z.array(z.record(z.string(), z.unknown())),
    }),
  },
  review: {
    write: true,
    run: api.review as Run,
    description:
      "Confirm, fix or reject something, or report a person who may be alive.",
    input: z.object({
      subject: z.string(),
      decision: z.enum(["confirm", "fix", "reject", "may-be-alive"]),
      reason: s,
      field: s,
      value: s,
      note: s,
      checkedScan: z.boolean().optional(),
      by: z.object({ kind: z.enum(["person", "model"]), name: s }).optional(),
      session: s,
    }),
  },
  undo: {
    write: true,
    run: api.undo as Run,
    description:
      "Hide everything from one run. Calling it again brings it back. With delete: true it is deleted for good, also from the person's account; ask them first.",
    input: z.object({ session: z.string(), delete: z.boolean().optional() }),
  },
};

export const isWriteTool = (name: unknown) =>
  typeof name === "string" &&
  Object.hasOwn(TOOLS, name) &&
  TOOLS[name as keyof typeof TOOLS].write;

export function mcpHandler(db: D1Database, writer: Writer | null) {
  return createMcpHandler(
    () => {
      const server = new McpServer({ name: PUBLIC_NAME, version: "0.1.0" });
      for (const [name, tool] of Object.entries(TOOLS)) {
        server.registerTool(
          name,
          {
            description: tool.description.replace(PUBLIC_URL, siteUrl()),
            inputSchema: tool.input,
            annotations: { readOnlyHint: !tool.write },
          },
          async (args: Record<string, unknown>) => {
            const fail = (text: string) => ({
              isError: true,
              content: [{ type: "text" as const, text }],
            });
            if (tool.write && !writer) return fail("Writing needs sign-in.");
            try {
              return {
                content: [
                  {
                    type: "text" as const,
                    text: JSON.stringify(
                      await tool.run(db, args, writer?.author),
                    ),
                  },
                ],
              };
            } catch (e) {
              if (e instanceof api.ApiError) return fail(e.message);
              console.error(
                "tool failed",
                e instanceof Error ? e.name : "error",
              );
              return fail("The server failed.");
            }
          },
        );
      }
      return server;
    },
    { route: "/mcp" },
  );
}
