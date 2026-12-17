// Public-version API client: instead of POSTing to a server, calls
// run the original room logic (server/src/actions.ts) directly in the
// browser against the encrypted local save. Every player therefore
// starts from zero and keeps their own save in their own browser.
//
// Dialogue data addresses the player as {name}; every response
// string has that placeholder swapped for the player's own chosen
// name (legacy saves may still hold the original owner's name in
// old log lines, so that is swapped too), so renaming also updates
// old log lines.

import { Actions } from "../../server/src/actions";
import {
  fetchLocalWeather,
  getPlayerName,
  localDb,
} from "./localSave";

type Handler = (ctx: unknown, args: never) => Promise<unknown>;

function makeCtx() {
  return {
    db: () => localDb,
    tool: {
      // The original fetched Taichung weather through a server tool;
      // the public version fetches Open-Meteo for the player's chosen
      // place （臺中市 unless they opted into their own region).
      weather: async () => {
        const w = await fetchLocalWeather();
        return {
          content: {
            conditions: {
              temperature: w.temperature,
              unit: "C",
              description: w.description,
            },
          },
        };
      },
    },
    invalidateQueries: () => {},
  };
}

function personalize(value: unknown, name: string): unknown {
  if (typeof value === "string") {
    return value.split("玄音").join(name).split("{name}").join(name);
  }
  if (Array.isArray(value)) return value.map((v) => personalize(v, name));
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) out[k] = personalize(v, name);
    return out;
  }
  return value;
}

type ActionMap = typeof Actions;
export type ApiResponse<A, K extends keyof A> = Awaited<ReturnType<A[K]>>;

export const api = new Proxy({} as ActionMap, {
  get(_target, prop: string) {
    const def = (Actions as Record<string, { handler: Handler }>)[prop];
    if (!def) return undefined;
    return async (args: unknown) => {
      try {
        const result = await def.handler(makeCtx(), (args ?? {}) as never);
        return personalize(result, getPlayerName());
      } catch (err) {
        if (err instanceof Error && (err.message.includes("玄音") || err.message.includes("{name}"))) {
          throw new Error(err.message.split("玄音").join(getPlayerName()).split("{name}").join(getPlayerName()));
        }
        throw err;
      }
    };
  },
});
