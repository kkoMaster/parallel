# 並報（Parallel）網站營運文件

本資料夾是網站營運的第一步計劃與可先交出的草稿，現已放在倉庫的 `docs/ops/`，供審閱。這些檔案原先只在箱子上，現在以文件形式進倉庫。把文件放進倉庫、或開啟拉取請求，都不是上線許可，也不是同意購買主機或域名、註冊 Cloudflare 或其他帳號，或把倉庫改為公開。

- 專案：並報（英文 Parallel），未付費志願、開源的新聞對照平台。
- 寫作時間：2026-12-02 23:07（香港時間，UTC+8）。已確認的 v0 範圍於同日寫進 [ops-plan.md](ops-plan.md)。
- 對齊倉庫：https://github.com/kkoMaster/parallel （目前為私人倉庫）。
- 起步程式已在 `main`。[PR #1](https://github.com/kkoMaster/parallel/pull/1) 已於 2026-12-02 23:05（香港時間，UTC+8）合併，合併提交 `82d89a96cc9ca146cd7c95c7e19b4027348b5bc8`。技術堆疊與目錄以 `main` 為準。

v0 範圍以 [ops-plan.md](ops-plan.md) 開頭所記為準。那是專案總負責人轉達、負責人已確認的範圍：第一刀先做原標題對照與覆蓋表；摘要下一刀再加；熱點榜與早報仍放下一版。

> **部署草稿尚未實測，不是正式上線用。** [drafts/](drafts/) 裡的 Docker Compose、Dockerfile、`.dockerignore` 與環境變數範例都沒有做過實機建置或驗證，不能當成可上線的設定。

## 檔案

| 路徑 | 用途 | 性質 |
| --- | --- | --- |
| [ops-plan.md](ops-plan.md) | 第一步營運計劃（上線、部署與更新、備份、自架、現況與順序） | 計劃，供審閱 |
| [self-host.md](self-host.md) | 自行架設說明草稿 | 草稿 |
| [drafts/docker-compose.yml](drafts/docker-compose.yml) | 本機／自架用 Compose 佔位，對應 `main` 的兩個 Node 行程 | 草稿，尚未實測，不是正式上線用 |
| [drafts/Dockerfile.api](drafts/Dockerfile.api) | API 映像草稿（Hono / `@parallel/api`） | 草稿，尚未實測，不是正式上線用 |
| [drafts/Dockerfile.web](drafts/Dockerfile.web) | 前端映像草稿（Next.js / `@parallel/web`） | 草稿，尚未實測，不是正式上線用 |
| [drafts/.dockerignore](drafts/.dockerignore) | 建置映像時建議忽略的路徑 | 草稿，尚未實測，不是正式上線用 |
| [drafts/env.production.example](drafts/env.production.example) | 公開站或 Compose 用的環境變數範例（延續倉庫內 [`.env.example`](../../.env.example)） | 草稿，尚未實測，不是正式上線用 |
| [checklists/deploy.md](checklists/deploy.md) | 部署檢查清單 | 草稿 |
| [checklists/backup.md](checklists/backup.md) | 備份與故障恢復檢查清單 | 草稿 |

倉庫 `main` 已有本機說明（[README.md](../../README.md)）、架構（[docs/architecture.md](../architecture.md)）、貢獻方式（[CONTRIBUTING.md](../../CONTRIBUTING.md)）和 [`.env.example`](../../.env.example)。上列草稿是營運與自架部署的補充，不是要覆蓋那些檔案。
