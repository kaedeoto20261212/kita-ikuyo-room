import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { initSave } from "./localSave";
import "./theme.css";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, refetchOnWindowFocus: false },
  },
});

// Private visit statistics (2026-12-17): one silent beacon per
// browser session, only on the public site. Nothing is shown on the
// page and no personal data is sent — the worker counts sessions
// and approximate daily uniques from a daily-salted hash.
// "Played" (2026-12-19): a second one-shot beacon once the session
// looks like actual play — stayed 60 seconds, or made 5 pointer /
// key interactions, whichever comes first. Passive listeners and a
// single timer, removed as soon as it fires, so rhythm gameplay
// frame rate is untouched.
try {
  if (window.location.hostname === "kita-ikuyo-room.ikuyo777.workers.dev") {
    if (!sessionStorage.getItem("kita-stats-beacon")) {
      sessionStorage.setItem("kita-stats-beacon", "1");
      void fetch("/__stats/visit", { method: "POST", keepalive: true }).catch(
        () => undefined,
      );
    }
    if (!sessionStorage.getItem("kita-stats-played")) {
      let interactions = 0;
      let done = false;
      const markPlayed = () => {
        if (done) return;
        done = true;
        window.clearTimeout(timer);
        window.removeEventListener("pointerdown", onInteract, true);
        window.removeEventListener("keydown", onInteract, true);
        try {
          sessionStorage.setItem("kita-stats-played", "1");
        } catch {
          // ignore
        }
        void fetch("/__stats/played", {
          method: "POST",
          keepalive: true,
        }).catch(() => undefined);
      };
      const onInteract = () => {
        interactions += 1;
        if (interactions >= 5) markPlayed();
      };
      const timer = window.setTimeout(markPlayed, 60_000);
      window.addEventListener("pointerdown", onInteract, {
        capture: true,
        passive: true,
      });
      window.addEventListener("keydown", onInteract, {
        capture: true,
        passive: true,
      });
    }
  }
} catch {
  // Statistics must never affect the room.
}

const rootEl = document.querySelector<HTMLElement>("[data-room-root]");
if (!rootEl) {
  throw new Error("missing room root element");
}

// Decrypt (or create) the local save before first render so the room
// opens straight into the player's own state.
void initSave().then(() => {
  createRoot(rootEl).render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    </StrictMode>,
  );
});
