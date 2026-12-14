# 喜多房間公開版原始碼

由原房間 xi-duo-yu-dai-de-dian-zi-chong-wu-fang-jian 複製改造：遊戲邏輯原封不動在瀏覽器跑，存檔 AES-GCM 加密存 localStorage。
重建：client/src/assets 需連回原房間 assets，node_modules 連回原房間；bun build.mjs && python3 assemble.py（assemble 寫入公開版 artifact 目錄）。
原房間改版後同步：把原房間 client/src、server/src 重新複製過來，重打公開版補丁（localSave/publicUi/api/main/sdkShim/schema 與 App/tarot/actions 小改），再打包。
