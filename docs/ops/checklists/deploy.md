# 部署檢查清單（草稿）

對齊 https://github.com/kkoMaster/parallel 的 `main`（起步程式已在 `main`）。核對時間：2026-12-02 23:07（香港時間，UTC+8）。在負責人明確要求前，不購買主機、域名或付費服務，也不對外發佈。

公開站第一階段要準備什麼，以 [ops-plan.md](../ops-plan.md) 開頭所記為準。那是專案總負責人轉達、負責人已確認的 v0 範圍：第一刀先做原標題對照與覆蓋表；摘要下一刀再加；熱點榜與早報仍放下一版。第一刀不必為早報或熱點榜準備部署。及時更新仍要等目錄來源接上之後。

## 發佈前

- [ ] 從最新 `main` 開分支，變更已用拉取請求合併（不要只在運行機器上改檔）。
- [ ] 已跑 `npm run check`、`npm run typecheck`、`npm run lint`。
- [ ] 目錄沒有全文欄位、沒有政治傾向或立場光譜欄位；短摘與摘要長度符合檢查規則。
- [ ] 沒有把 `.env`、密鑰或新聞正文提交進 git。
- [ ] 若建置前端，`API_PROXY_TARGET` 在 `next build` 時已指向 API 的實際位址（本機預設 `http://127.0.0.1:4317`，Compose 內建議 `http://api:4317`）。
- [ ] 運行機器已安裝 Node.js 20 或更新版本，或改用（仍屬草稿、尚未實測、不是正式上線用的）Compose。

## 啟動

- [ ] 在倉庫根目錄安裝依賴並啟動 API 與網頁：

```bash
npm install
npm run start -w @parallel/api
npm run build -w @parallel/web
npm run start -w @parallel/web
```

  或依 [../drafts/docker-compose.yml](../drafts/docker-compose.yml) 的說明啟動 Compose。該檔尚未實測，不是正式上線用。

- [ ] `GET http://127.0.0.1:4317/health`（或公開代理後的對應位址）回傳 `{"ok":true}`。
- [ ] `GET /v1/catalog` 與網頁的 `/backend/v1/catalog` 回傳合法 JSON。
- [ ] 用瀏覽器打開網頁連接埠（預設 4318），看得到原標題並列，連結指向原文（樣本為 `example.com` 佔位）。
- [ ] 進程會在登出後繼續跑（若這是長期預覽，用系統服務或 Compose 的 `restart`，不要只開一個會被關掉的終端機）。

## 發佈後

- [ ] 記下一併部署的 git 提交雜湊，以便故障時回退。
- [ ] 確認日誌有寫到約定位置。
- [ ] 未獲負責人同意前，不要把位址公開宣傳，也不要連接自訂域名。

## 現況限制（不要勾成已完成）

- 沒有即時收稿或排程；更新目錄須改 `catalog.ts`（或日後的適配器）再重載／Redeploy。及時更新仍要等目錄來源接上，不在 v0 第一刀。
- 第一刀是原標題對照與覆蓋表。不必為早報或熱點榜準備部署。摘要下一刀再加，這份清單不把摘要、早報或熱點榜勾成第一階段已完成。
- 根目錄還沒有統一的正式啟動指令。
- Compose／Dockerfile 仍是未實測草稿，不是正式上線用。
