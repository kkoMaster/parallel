# 並報（Parallel）自行架設說明（草稿）

> 這是營運草稿，現放在倉庫的 `docs/ops/self-host.md`。尚未實測，不是正式上線用。本機開發步驟以倉庫根目錄的 [README.md](../../README.md) 為準。本文補充正式啟動、Docker，以及日後用設定檔接來源的方向。
>
> 對齊：https://github.com/kkoMaster/parallel 的 `main`（起步程式已在 `main`）。核對時間：2026-12-02 23:07（香港時間，UTC+8）。
>
> 這是未付費志願、開源項目。倉庫目前仍為私人；他人要自行克隆，須等負責人把倉庫改為公開，或另行授權。

## 這一版能跑什麼

- 兩個行程：Next.js 網頁（預設 4318）與 Hono API（預設 4317）。
- 頁面經由 `/backend/*` 讀 `GET /v1/catalog`。健康檢查：`GET /health`，應回傳 `{"ok":true}`。
- 預設目錄來自 `docs/sources.yaml` 已記錄的公開 RSS／Atom。虛構「山城市」樣本仍留在 `services/api/src/catalog.ts`，供 `mode: sample` 使用。沒有資料庫伺服器。feed 元資料寫在本機 `data/`。
- 不存新聞全文，不標政治傾向或立場光譜，不用「不同國家」或境外勢力等架構分類來源。

## 需求

- Node.js 20 或更新（`node -v` 確認）。
- 打開並在**倉庫根目錄**操作（含 `apps`、`services` 的那一層），不要只開 `apps/web`。
- 可選：Docker 與 Docker Compose，用來查看 [drafts/](drafts/) 的映像草稿。那些檔尚未實測，不是正式上線用。

## 本機開發（與倉庫 README 相同）

```bash
npm install
npm run dev
```

然後打開：

- 網頁：http://127.0.0.1:4318
- API 健康檢查：http://127.0.0.1:4317/health
- API 目錄：http://127.0.0.1:4317/v1/catalog

預設值不必建環境變數檔。若要改 API 連接埠，見倉庫 [`.env.example`](../../.env.example)：設定 `API_PORT`，並在 `apps/web/.env.local` 寫入 `API_PROXY_TARGET`。

檢查：

```bash
npm run check
npm run typecheck
npm run lint
```

## 正式環境啟動（草稿）

根目錄目前沒有統一的 `start` / `build` 指令。兩個套件可分別啟動：

```bash
npm install
npm run start -w @parallel/api
npm run build -w @parallel/web
npm run start -w @parallel/web
```

注意：`API_PROXY_TARGET` 寫在 `apps/web/next.config.ts`，製作前端或執行 `next build` 時就應指向 API 的實際位址。Compose 網路內建議用 `http://api:4317`。不要假設建置完成後再改環境變數一定會生效。

發佈後確認健康檢查、經網頁的 `/backend/v1/catalog` 可讀，以及原標題可連回原文。

## 用 Docker Compose（草稿，尚未實測，不是正式上線用）

草稿在 [drafts/](drafts/)：[docker-compose.yml](drafts/docker-compose.yml)、[Dockerfile.api](drafts/Dockerfile.api)、[Dockerfile.web](drafts/Dockerfile.web)、[.dockerignore](drafts/.dockerignore)、[env.production.example](drafts/env.production.example)。這些檔沒有對 `main` 做過實機建置，不能當成已驗證的發佈方式，也不是正式上線用。

檔案放在 `docs/ops/drafts/`。建置環境必須是倉庫根目錄（含 `package.json`、`apps/`、`services/`、`packages/`、`package-lock.json`）。於倉庫根目錄對應的指令是：

```bash
docker compose -f docs/ops/drafts/docker-compose.yml up --build
```

這條指令尚未實測。預設仍是網頁 4318、API 4317。`.dockerignore` 要放在建置環境根目錄才會被 Docker 讀取；現在這份只是留在 `docs/ops/drafts/` 的草稿，沒有接到正式建置。

## 現在如何換自己的來源

虛構樣本仍在 `services/api/src/catalog.ts`。要改樣本，編輯該檔，然後跑 `npm run check` 並重載 API。細節見 [CONTRIBUTING.md](../../CONTRIBUTING.md)。

預設 `sources.yaml` 是 `mode: feeds` 且 `roster: editorial`，會輪詢 `docs/sources.yaml` 裡預設出口已記錄的公開 RSS 或 Atom。要改回虛構樣本，把 `mode` 設成 `sample`。自行架設自己的 feed 時，格式見 `sources.example.yaml`，並刪去 `roster: editorial`。

每個來源需要：`id`、繁體中文與英文名稱、已列出類型之一（`government`、`public_broadcaster`、`commercial_broadcaster`、`newspaper`、`digital_news_platform`、`independent_media`、`international_media`、`aggregator`）、首頁網址。每則報道需要：該來源的原標題、短摘、原文連結、發稿時間。不要把正文貼進倉庫。

公開目錄把每個已設定的來源標成已見、未見或無法核對。未見只適用於已成功核對、且這題沒有報道的來源，不表示該來源沒有採訪。沒有接入的來源不應出現。失敗、略過或尚未輪詢的來源是無法核對，不是未見。沒有公開 RSS 的來源仍留在表上。

## 已過濾軟文誰可以看

以下是專案總負責人轉達、負責人已確認的產品決定，不是本說明自行加上的規則：

- 已過濾軟文只給營運者與自行架設者檢視，一般使用者須走進階選項。

自行架設時，你是營運者，可以在來源設定頁檢視這些項目，也可以讀 `GET /v1/filtered` 與 `GET /v1/review`。給一般使用者看的事件列表不列出它們。一般使用者要在事件頁打開進階選項，才會讀 `GET /v1/events/:id/filtered`。這些路由只有標題和連結，沒有全文。

## 日後用設定檔接來源（尚未實作，佔位）

`CatalogAdapter` 讀倉庫根目錄的 `sources.yaml`。預設是 `mode: feeds` 且 `roster: editorial`，來源與公開供應以 `docs/sources.yaml` 為準。沒有用 `config/sources.yaml` 這個佔位路徑。

適配器仍只回傳標題、短摘和連結，不存全文。已過濾軟文誰可以看，見上一節。

## 公開站與自架不是同一份名單

負責人公開營運的網站會有一份公開站信源名單（尚未定稿）。你自行架設時，用的是你自己列入的來源。請如實寫明這是未付費志願項目。

## 授權

MIT，見倉庫 [LICENSE](../../LICENSE)。版權行目前為「Parallel contributors」。
