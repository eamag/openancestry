// Who a record belongs to. Kept apart from the sign-in code so that api.ts does not depend on it.
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}

export type Outgoing = {
  collection: string;
  rkey: string;
  value: Record<string, unknown>;
};

/** A signed-in person. Without an author, records belong to the project and live only in the index. */
export type Author = {
  did: string;
  handle: string;
  /** Writes records into the person's account. For each one: undefined, or why it was refused. */
  write(records: Outgoing[]): Promise<(string | undefined)[]>;
  /** Deletes records from the person's account. False if that failed. */
  remove(uris: string[]): Promise<boolean>;
};
