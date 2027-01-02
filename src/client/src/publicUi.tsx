// Public-version UI: first-visit welcome (choose your nickname)
// and the save-management panel (encrypted export/import, reset).
// Each player's save lives only in their own browser, starting
// from zero. The weather region picker was removed 2027-01-02
// together with the weather badge (the header now shows the
// player's name; renaming costs 100 diamonds).

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Download, RotateCcw, Save, Upload } from "lucide-react";
import {
  exportSaveCode,
  importSaveCode,
  resetSave,
  setPlayerName,
} from "./localSave";
import kitaImg from "./assets/kita.webp";

const btnPrimary =
  "min-h-11 rounded-full bg-[#f06a8a] px-5 py-2.5 text-sm font-black text-white shadow-sm transition-transform active:scale-95 disabled:opacity-50";
const btnSoft =
  "min-h-11 rounded-full bg-black/[0.06] px-4 py-2.5 text-sm font-black text-[var(--text)] transition-transform active:scale-95 disabled:opacity-50 dark:bg-white/10";
const inputCls =
  "min-h-11 w-full rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-base font-bold text-[var(--text)] outline-none focus:border-[#f06a8a]";

export function WelcomeModal({ onDone }: { onDone: () => void }) {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [importCode, setImportCode] = useState("");
  const [showImport, setShowImport] = useState(false);

  const start = async () => {
    setBusy(true);
    setMsg("");
    try {
      await setPlayerName(name.trim() || "主人");
      await queryClient.invalidateQueries({ queryKey: ["room"] });
      onDone();
    } finally {
      setBusy(false);
    }
  };

  const doImport = async () => {
    setBusy(true);
    setMsg("");
    try {
      await importSaveCode(importCode);
      window.location.reload();
    } catch {
      setMsg("這串進度備份讀不出來，確認有完整複製再試一次喔。");
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-end justify-center bg-black/55 p-3 backdrop-blur-[2px] sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-label="歡迎來到喜多郁代的房間"
    >
      <div className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-[28px] bg-[var(--surface)] p-5 shadow-2xl">
        <div className="flex items-center gap-3">
          <img
            src={kitaImg}
            alt="喜多郁代"
            className="h-16 w-16 shrink-0 rounded-3xl object-cover object-top"
          />
          <div className="min-w-0">
            <h2 className="text-xl font-black tracking-wide">
              歡迎來到喜多的房間！
            </h2>
            <p className="mt-0.5 text-sm font-bold leading-relaxed text-[var(--dim)]">
              我是結束樂團的主唱喜多郁代。先告訴我喜多要怎麼稱呼你，以後我就這樣叫你啦♪
            </p>
          </div>
        </div>

        <label className="mt-4 block text-sm font-black" htmlFor="player-name">
          遊戲暱稱（喜多對你的稱呼）
        </label>
        <input
          id="player-name"
          className={`${inputCls} mt-1.5`}
          value={name}
          maxLength={16}
          placeholder="例如：小明（不填就叫你「主人」）"
          autoComplete="off"
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !busy) void start();
          }}
        />

        <p className="mt-3 text-[13px] font-medium leading-relaxed text-[var(--dim)]">
          存檔從 0 開始；換手機或瀏覽器前，記得按上方「存檔」匯出進度備份帶走。郁代的文字台詞會用這個名字稱呼你，語音則會叫你「主人」喔。名字會顯示在房間右上角，之後想換名字可以點它花 100 鑽石改名。
        </p>

        {msg && (
          <p className="mt-3 rounded-2xl bg-[#fff0c9] px-3.5 py-2.5 text-sm font-bold text-[#9a6a12] dark:bg-[#57451c] dark:text-[#ffd98a]">
            {msg}
          </p>
        )}

        <div className="mt-4 grid gap-2">
          <button
            type="button"
            className={btnPrimary}
            disabled={busy}
            onClick={() => void start()}
          >
            開始玩
          </button>
        </div>

        <button
          type="button"
          className="mt-3 min-h-11 w-full text-sm font-black text-[#c2436b] dark:text-[#ffb9cc]"
          aria-expanded={showImport}
          onClick={() => setShowImport((v) => !v)}
        >
          已經有遊戲進度？匯入進度備份
        </button>
        {showImport && (
          <div className="grid gap-2">
            <textarea
              className={`${inputCls} min-h-24 text-sm`}
              value={importCode}
              placeholder="把之前匯出的遊戲進度備份整串貼上來"
              aria-label="遊戲進度備份"
              onChange={(e) => setImportCode(e.target.value)}
            />
            <button
              type="button"
              className={btnSoft}
              disabled={busy || !importCode.trim()}
              onClick={() => void doImport()}
            >
              <Upload size={15} className="mr-1 inline" aria-hidden />
              匯入並繼續玩
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export function PublicPanel() {
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [importCode, setImportCode] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);

  const downloadSave = async () => {
    setBusy(true);
    try {
      const code = await exportSaveCode();
      const blob = new Blob([code], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `kita-room-save-${new Date().toISOString().slice(0, 10)}.txt`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      setMsg("備份檔下載好了，收好它，換裝置時匯入就能接著玩。");
    } catch {
      setMsg("匯出失敗，再試一次看看。");
    }
    setBusy(false);
  };

  const copySave = async () => {
    setBusy(true);
    try {
      const code = await exportSaveCode();
      await navigator.clipboard.writeText(code);
      setMsg("進度備份複製好了，貼到記事本或訊息裡保存吧。");
    } catch {
      setMsg("複製失敗，改用「下載備份檔」吧。");
    }
    setBusy(false);
  };

  const doImport = async (code: string) => {
    if (!code.trim()) return;
    setBusy(true);
    setMsg("");
    try {
      await importSaveCode(code);
      window.location.reload();
    } catch {
      setMsg("這份存檔讀不出來，確認有完整複製、沒有被改過再試一次喔。");
      setBusy(false);
    }
  };

  const doReset = async () => {
    setBusy(true);
    await resetSave();
    window.location.reload();
  };

  return (
    <section
      id="public-panel"
      aria-label="玩家與存檔設定"
      className="rounded-3xl bg-[#ffe9ee]/70 p-3.5 dark:bg-white/[0.06]"
    >
      <h3 className="flex items-center gap-1.5 text-sm font-black">
        <Save size={16} aria-hidden /> 玩家與存檔
      </h3>
      <p className="mt-1 text-[13px] font-medium leading-relaxed text-[var(--dim)]">
        遊戲進度保存在這個瀏覽器裡。清除瀏覽器資料或換裝置前，先匯出進度備份帶走。
      </p>

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          className={btnPrimary}
          disabled={busy}
          onClick={() => void downloadSave()}
        >
          <Download size={15} className="mr-1 inline" aria-hidden />
          下載備份檔
        </button>
        <button
          type="button"
          className={btnSoft}
          disabled={busy}
          onClick={() => void copySave()}
        >
          複製進度備份
        </button>
      </div>

      <div className="mt-3 grid gap-2">
        <label className="text-sm font-black" htmlFor="import-code">
          匯入進度備份（會覆蓋目前進度）
        </label>
        <textarea
          id="import-code"
          className={`${inputCls} min-h-20 text-sm`}
          value={importCode}
          placeholder="貼上進度備份，或用下方按鈕選備份檔"
          onChange={(e) => setImportCode(e.target.value)}
        />
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={btnSoft}
            disabled={busy || !importCode.trim()}
            onClick={() => void doImport(importCode)}
          >
            <Upload size={15} className="mr-1 inline" aria-hidden />
            匯入貼上的進度備份
          </button>
          <label className={`${btnSoft} inline-flex cursor-pointer items-center`}>
            <Upload size={15} className="mr-1 inline" aria-hidden />
            選備份檔匯入
            <input
              type="file"
              accept=".txt,text/plain"
              className="sr-only"
              aria-label="選備份檔匯入"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                void file.text().then((text) => doImport(text));
                e.target.value = "";
              }}
            />
          </label>
        </div>
      </div>

      <div className="mt-4 border-t border-black/[0.06] pt-3 dark:border-white/10">
        {!confirmReset ? (
          <button
            type="button"
            className="min-h-11 rounded-full px-4 py-2.5 text-sm font-black text-[#c2436b] transition-transform active:scale-95 dark:text-[#ffb9cc]"
            disabled={busy}
            onClick={() => setConfirmReset(true)}
          >
            <RotateCcw size={15} className="mr-1 inline" aria-hidden />
            重置存檔，從 0 開始
          </button>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-black">
              真的要刪掉目前進度、從 0 開始嗎？
            </span>
            <button
              type="button"
              className="min-h-11 rounded-full bg-[#e5484d] px-4 py-2.5 text-sm font-black text-white transition-transform active:scale-95 disabled:opacity-50"
              disabled={busy}
              onClick={() => void doReset()}
            >
              確定重置
            </button>
            <button
              type="button"
              className={btnSoft}
              disabled={busy}
              onClick={() => setConfirmReset(false)}
            >
              先不要
            </button>
          </div>
        )}
      </div>

      {msg && (
        <p
          role="status"
          className="mt-3 rounded-2xl bg-[#fff0c9] px-3.5 py-2.5 text-sm font-bold text-[#9a6a12] dark:bg-[#57451c] dark:text-[#ffd98a]"
        >
          {msg}
        </p>
      )}
    </section>
  );
}
