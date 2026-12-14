// Public-version stand-in for @hatch/space-sdk + drizzle-orm helpers.
// The game logic in actions.ts is the original room's logic unchanged;
// only its runtime plumbing is swapped: defineAction returns the
// definition as-is (the client calls handlers directly), z is a
// chainable no-op schema (shapes were only used for typing), and
// eq/lt/desc build the tiny conditions localSave understands.

export { eq, lt, desc } from "../../client/src/localSave";

type Schema = {
  [method: string]: (...args: unknown[]) => Schema;
};

function schema(): Schema {
  // Any chained validator (.nullable/.optional/.int/.min/…) is a
  // no-op returning the same schema.
  const s: Schema = new Proxy({} as Schema, {
    get: () => () => s,
  });
  return s;
}

export const z = {
  object: (_shape?: unknown) => schema(),
  string: () => schema(),
  number: () => schema(),
  boolean: () => schema(),
  array: (_item?: unknown) => schema(),
  enum: (_values?: unknown) => schema(),
  literal: (_value?: unknown) => schema(),
  union: (_options?: unknown) => schema(),
  record: (_key?: unknown, _value?: unknown) => schema(),
};

export function defineAction<T>(def: T): T {
  return def;
}

export type ActionsModule = Record<string, unknown>;

export interface Ctx {
  db: <T>() => unknown;
  tool: {
    weather: (
      query: string,
      opts?: { timeout_secs?: number },
    ) => Promise<{
      content: {
        conditions: {
          temperature: number | null;
          unit: string;
          description: string;
        };
      };
    }>;
  };
  invalidateQueries: () => void;
}
