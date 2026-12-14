# 喜多郁代的房間（線上版）

Cloudflare Pages 靜態網站。Build command: `npm run build`，Output directory: `dist`。

`index.html` 為目前線上版建置產物；`assets-b64/` 為圖片與語音資源（因 GitHub connector 僅支援 UTF-8 文字推送，以 base64 保存，建置時還原至 `dist/assets/`，內容與原檔逐位元相同，見 assets-manifest.json 校驗碼）。`src/` 為公開版原始碼參考。

玩家進度保存在各自瀏覽器 localStorage，更新網站不清除存檔；備份匯出/匯入與禮物箱序號功能保留於 index.html。
