// Public-version UI: first-visit welcome (choose your nickname and
// weather region) and the save-management panel (weather region,
// encrypted export/import, reset). Each player's save lives only in
// their own browser, starting from zero.
//
// Region choice (restored 2026-12-14): Taiwan county/city dropdown
// plus a city search (Open-Meteo geocoding), shown both in the
// welcome modal and in the save panel so the window weather can be
// changed later. Default is 臺中市.

import { useId, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Download, RotateCcw, Save, Upload } from "lucide-react";
import { api } from "./api";
import {
  exportSaveCode,
  getMeta,
  importSaveCode,
  resetSave,
  setPlayerName,
  setWeatherPlace,
  type WeatherPlace,
} from "./localSave";
import kitaImg from "./assets/kita.webp";

const btnPrimary =
  "min-h-11 rounded-full bg-[#f06a8a] px-5 py-2.5 text-sm font-black text-white shadow-sm transition-transform active:scale-95 disabled:opacity-50";
const btnSoft =
  "min-h-11 rounded-full bg-black/[0.06] px-4 py-2.5 text-sm font-black text-[var(--text)] transition-transform active:scale-95 disabled:opacity-50 dark:bg-white/10";
const inputCls =
  "min-h-11 w-full rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-base font-bold text-[var(--text)] outline-none focus:border-[#f06a8a]";

const TW_PLACES: [string, number, number][] = [
  ["基隆市", 25.128, 121.742],
  ["臺北市", 25.033, 121.565],
  ["新北市", 25.012, 121.465],
  ["桃園市", 24.994, 121.301],
  ["新竹市", 24.804, 120.971],
  ["新竹縣", 24.839, 121.012],
  ["苗栗縣", 24.565, 120.821],
  ["臺中市", 24.137, 120.686],
  ["彰化縣", 24.081, 120.538],
  ["南投縣", 23.961, 120.972],
  ["雲林縣", 23.709, 120.431],
  ["嘉義市", 23.48, 120.449],
  ["嘉義縣", 23.452, 120.255],
  ["臺南市", 22.999, 120.227],
  ["高雄市", 22.616, 120.313],
  ["屏東縣", 22.677, 120.489],
  ["宜蘭縣", 24.702, 121.738],
  ["花蓮縣", 23.991, 121.601],
  ["臺東縣", 22.758, 121.144],
  ["澎湖縣", 23.571, 119.579],
  ["金門縣", 24.436, 118.318],
  ["連江縣", 26.16, 119.951],
];

interface GeoResult {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  admin1?: string;
  country?: string;
}

function RegionPicker() {
  const queryClient = useQueryClient();
  const uid = useId();
  const [cur, setCur] = useState<WeatherPlace>(() => getMeta().weatherPlace);
  const [q, setQ] = useState("");
  const [res, setRes] = useState<GeoResult[]>([]);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const pick = async (place: WeatherPlace) => {
    setBusy(true);
    try {
      await setWeatherPlace(place);
      setCur(place);
      setRes([]);
      setMsg(`好，天氣徽章改成${place.label}的天氣啦！`);
      try {
        const data = await api.refreshRoom({ force: true });
        queryClient.setQueryData(["room"], data);
      } catch {
        await queryClient.invalidateQueries({ queryKey: ["room"] });
      }
    } finally {
      setBusy(false);
    }
  };

  const search = async () => {
    const name = q.trim();
    if (!name) return;
    setBusy(true);
    setMsg("");
    try {
      const r = await fetch(
        "https://geocoding-api.open-meteo.com/v1/search?name=" +
          encodeURIComponent(name) +
          "&count=6&language=zh&format=json",
      );
      if (!r.ok) throw new Error(`geo ${r.status}`);
      const d = (await r.json()) as { results?: GeoResult[] };
      const list = Array.isArray(d.results) ? d.results : [];
      setRes(list);
      if (!list.length) {
        setMsg("找不到這個地區，換個寫法試試（例如：高雄市、Tokyo）。");
      }
    } catch {
      setMsg("搜尋失敗，檢查網路後再試一次。");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-4">
      <label className="block text-sm font-black" htmlFor={uid}>
        選擇地區（天氣徽章）
      </label>
      <p className="mt-1 text-[13px] font-medium leading-relaxed text-[var(--dim)]">
        目前地區：
        <span className="font-black text-[var(--text)]">{cur.label}</span>
      </p>
      <select
        id={uid}
        className={`${inputCls} mt-1.5`}
        value={TW_PLACES.some((x) => x[0] === cur.label) ? cur.label : ""}
        disabled={busy}
        aria-label="選擇臺灣縣市"
        onChange={(e) => {
          const x = TW_PLACES.find((y) => y[0] === e.target.value);
          if (x) void pick({ label: x[0], lat: x[1], lon: x[2], geo: false });
        }}
      >
        <option value="" disabled>
          臺灣縣市…
        </option>
        {TW_PLACES.map((x) => (
          <option key={x[0]} value={x[0]}>
            {x[0]}
          </option>
        ))}
      </select>
      <div className="mt-2 flex gap-2">
        <input
          className={inputCls}
          value={q}
          placeholder="或搜尋其他地區（例：高雄市、Tokyo）"
          aria-label="搜尋地區"
          autoComplete="off"
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              void search();
            }
          }}
        />
        <button
          type="button"
          className={`${btnSoft} shrink-0`}
          disabled={busy || !q.trim()}
          onClick={() => void search()}
        >
          搜尋
        </button>
      </div>
      {res.length > 0 && (
        <div className="mt-2 grid gap-1.5">
          {res.map((r) => {
            const sub = [r.admin1, r.country].filter(Boolean).join("・");
            return (
              <button
                key={r.id}
                type="button"
                className="min-h-11 rounded-2xl bg-black/[0.04] px-3.5 py-2 text-left text-sm font-bold text-[var(--text)] transition-transform active:scale-[0.98] dark:bg-white/[0.07]"
                disabled={busy}
                onClick={() =>
                  void pick({
                    label: r.name,
                    lat: r.latitude,
                    lon: r.longitude,
                    geo: true,
                  })
                }
              >
                {sub ? `${r.name}（${sub}）` : r.name}
              </button>
            );
          })}
        </div>
      )}
      {msg && (
        <p
          role="status"
          className="mt-2 text-[13px] font-bold leading-relaxed text-[#c2436b] dark:text-[#ffb9cc]"
        >
          {msg}
        </p>
      )}
    </div>
  );
}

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

        <RegionPicker />

        <p className="mt-3 text-[13px] font-medium leading-relaxed text-[var(--dim)]">
          存檔從 0 開始；換手機或瀏覽器前，記得按上方「存檔」匯出進度備份帶走。天氣徽章會依你選擇的地區顯示當地天氣，之後也能在「存檔」裡更換。郁代的文字台詞會用這個名字稱呼你，語音則會叫你「主人」喔，所以請勿亂取名，一旦決定稱呼後便無法更改。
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

      <RegionPicker />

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
