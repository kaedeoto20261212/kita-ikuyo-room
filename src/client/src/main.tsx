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
try {
  if (
    window.location.hostname === "kita-ikuyo-room.ikuyo777.workers.dev" &&
    !sessionStorage.getItem("kita-stats-beacon")
  ) {
    sessionStorage.setItem("kita-stats-beacon", "1");
    void fetch("/__stats/visit", { method: "POST", keepalive: true }).catch(
      () => undefined,
    );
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
