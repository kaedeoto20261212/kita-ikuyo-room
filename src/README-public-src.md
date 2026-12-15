# 喜多房間公開版原始碼

由原房間 xi-duo-yu-dai-de-dian-zi-chong-wu-fang-jian 複製改造：遊戲邏輯原封不動在瀏覽器跑，存檔 AES-GCM 加密存 localStorage。
重建：client/src/assets 需連回原房間 assets，node_modules 連回原房間；bun build.mjs && python3 assemble.py（assemble 寫入公開版 artifact 目錄）。
原房間改版後同步：把原房間 client/src、server/src 重新複製過來，重打公開版補丁（localSave/publicUi/api/main/sdkShim/schema 與 App/tarot/actions 小改），再打包。
2026-12-15 同步練團室（14 首原曲＋譜面）與主線劇情第一部四章：新增 client/src/rhythmChart.ts、rhythmUi.tsx、storyUi.tsx、server/src/rhythm.ts，schema shim 加 rhythmRecords（舊存檔缺欄位由 parseRhythmRecords 以空紀錄相容），App/actions 合併主房間新區塊並保留公開版補丁；assets 連回原房間（voice 以 voice-public 覆蓋同名檔）。
2026-12-15 同步練團室結算新規則：FULL COMBO 結算隨機吉他 +5~20、ALL PERFECT +15~30（不疊加、每次達成都給、與首次過關 +100 金幣 +100 鑽石並存、封頂 9,999、結算顯示吉他 +N、畫面無規則小字）；改 server/src/rhythm.ts（rhythmGuitarGain）、server/src/actions.ts、client/src/rhythmUi.tsx，assets 不變。
2026-12-15 同步日麻館全套（東風戰四選一、入場100金幣、名次+300/+200/+150/+1只發一次）與老虎機/刮刮樂副標拿掉（免費旋轉/待刮提示保留）：新增 client/src/mahjongEngine.ts、mahjongGame.ts、mahjongUi.tsx、server/src/mahjong.ts，schema shim 加 mahjongState（舊存檔缺欄位由 parseMahjongState 以空狀態相容），App/actions 合併主房間新區塊並保留公開版補丁；新頭像 member-kita.webp 一張（四邊無白邊），其餘頭像沿用既有 member 圖。線上版名稱「喜多郁代的一天」與 og 預覽圖保留，assemble.py 標題/og 同步更新。
2026-12-15 日麻館名次獎勵改版：入場100金幣不變，第一名+250、第二名+150、第三名+50、最後一名+1（取代300/200/150/1），只發一次、中途離開不退不發、金幣不足擋下不變，選人畫面只「入場100金幣」一行、無規則小字。改 server/src/mahjong.ts（MAHJONG_RANK_REWARDS）、actions/App 說明文字與 mahjongUi 註解，assets 不變，名稱「喜多郁代的一天」與 og 預覽圖保留。
2026-12-15 同步練團室載入 A+B 修復與說明調整：新增 client/src/rhythmSongLoader.ts、更新 rhythmUi.tsx——開歌單不再預載《青春情結》、點演奏才下載（方形按鈕顯示百分比＋進度條／解碼中、15 秒 stall 逾時顯示重新載入可重試、載入中其他按鈕鎖定）、持久快取 Cache Storage 上限 8 首／48MB LRU（舊版自動清除、fallback IndexedDB→記憶體，第一次打仍需下載整首）；刪「單點／雙押」「連點」兩行說明，「鍵盤 D F J K」與「PERFECT / GOOD / MISS 不計分，只看 COMBO」移到歌單最上方。assets 不變（與 manifest 逐檔比對零差異，og-preview.jpg 保留），名稱「喜多郁代的一天」、存檔／暱稱／選地區／匯出匯入等公開版補丁不變。
2026-12-15 同步練團室新 8 首（共 22 首）：INMU KING／AI 824 音符、在混亂中迷失／Las Vegas 774、蹦蹦跳跳 722、正要清醒 733、讓我聽見 782、昏厥／聯合公園 561、麻木感 624、新界 894，譜面與修剪後音檔原封搬自主房間（每分鐘 200 打點 ±10%、Las Vegas 多段 BPM 拍線、舊存檔新歌紀錄以空紀錄相容）；原 14 首各 700 音符、首次過關 +100 金幣 +100 鑽石、FC 吉他 +5~20／AP +15~30、載入進度與持久快取 8 首／48MB 不變。換裝圖內容與線上版相同者沿用既有資產檔名（index 內對回舊名），只新增 8 首音檔資產。名稱「喜多郁代的一天」與 og 預覽圖保留。
2026-12-15 同步主線劇情第五章「無法飛翔的魚」（31 段）與第六章「八景」（43 段）：標題／插圖／內文逐段原封搬自主房間未改寫，插圖 story-s1-ch5／ch6 兩張（四邊無白邊），與練團室新 8 首同一批上線。
2026-12-15 同步主線劇情第七章「前往你家」：標題／插圖／內文逐段原封搬自主房間未改寫，插圖 story-s1-ch7 一張（四邊無白邊，右邊白為窗光），換裝圖內容相同者沿用既有資產檔名，名稱「喜多郁代的一天」與 og 預覽圖保留，舊存檔相容。
2026-12-15 主線劇情標題調整與第八章：第一章改「翻轉孤獨」、第三章改「火速增援」、新增第八章「孤獨搖滾」（32 段，內文逐段照玄音原文；玄音未提供第八章插圖，閱讀頁無插圖、不重用其他章圖）。第一部共八章：翻轉孤獨／明天見／火速增援／跳躍女孩們／無法飛翔的魚／八景／前往你家／孤獨搖滾。名稱「喜多郁代的一天」與 og 預覽圖保留，舊存檔相容，資產不變（內容相同者沿用既有檔名）。
2026-12-15 第八章「孤獨搖滾」插圖補上：玄音提供 STARRY 舞台四人圖（story-s1-ch8，四邊無白邊），取代先前無插圖版；標題／內文不變，名稱與 og 預覽圖保留，舊存檔相容。
2026-12-15 同步主線劇情第九章「江之島電扶梯」（25 段）：標題／插圖／內文逐段原封搬自主房間未改寫，插圖 story-s1-ch9 一張（四人江之島海景自拍，四邊無白邊），第一部共九章；名稱「喜多郁代的一天」與 og 預覽圖保留，舊存檔相容。
2026-12-15 同步主線劇情第十章「黑夜之後」（37 段）：標題／插圖／內文逐段照玄音原文未改寫，插圖 story-s1-ch10 一張（四邊無白邊），第一部共十章；名稱「喜多郁代的一天」與 og 預覽圖保留，舊存檔相容。
