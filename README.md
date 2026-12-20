# 並報 Parallel

A free, self-hosted starter for comparing news coverage of the same story.

並報 is an open-source skeleton for a site that asks: for this story, what did each source actually publish? It is unpaid software. This version does not call a paid host. The sample page runs on your machine.

This repository is a scaffold for a small team. It is not a finished news product. The default reader pages poll the public RSS and Atom feeds recorded in `docs/sources.yaml`. A fictional Hilltown sample remains available for tests and self-hosting.

The name is 並報 / Parallel.

產品範圍 v0：[`docs/product-scope-v0.md`](docs/product-scope-v0.md)
工作項 v0：[`docs/work-items-v0.md`](docs/work-items-v0.md)

---

## English

### What it is for

A reader should be able to:

- See original headlines for the same story side by side, including when the accounts differ
- Read a short excerpt and open the original page
- See which configured sources covered the story, and which did not
- See heat counted separately for each source type: government, public broadcaster, commercial broadcaster, newspaper, digital news platform, independent media, and aggregator

Two existing kinds of tool suggest the shape. One groups coverage of a single story and, when the wording differs, puts the original headlines next to each other. The other merges duplicate items from the same outlet, counts heat by source rather than by how often a piece was copied, summarizes with links back to the originals, and keeps advertorials out of the count.

This starter also leaves room for what a once-a-day morning briefing misses. Official copy should not drown other source types, because heat is split by type and is not one blended score or a ranking. Daytime stories should be able to sit beside the morning ones. Public RSS/Atom ingest is described under Public feeds. The default reader uses the editorial list.

### What this version contains

- `apps/web` — a Next.js page for the sample story
- `services/api` — a small TypeScript API that serves the catalog
- `packages/shared` — types shared by the web app and the API
- `docs/architecture.md` — how the pieces fit, and what we refuse to store

The default catalog is built from public feeds on the editorial list. The sample outlets, kept for tests, are fictional (Hilltown / 山城市). Sample links point at `example.com` and are placeholders.

### What this version does not do

- No left/right, blue/green, or other political-lean labels
- No full article text. Headlines, short excerpts, a short summary, original wording placed side by side, and links only. The summary is not a substitute for the original, and the claim comparison does not pick a version
- No accounts, payments, or hosted service
- No tools for getting around network restrictions
- No scraping and no hot-topics board. Public RSS/Atom polling is optional and only uses feeds you list in `sources.yaml`

### Run it locally

Install [Node.js](https://nodejs.org/) 20 or newer. Check with `node -v`.

From the repository root (the folder that contains `apps` and `services`):

```bash
npm install
npm run dev
```

Then open:

- Web: http://127.0.0.1:4318
- API health: http://127.0.0.1:4317/health
- API catalog: http://127.0.0.1:4317/v1/catalog

`npm run dev` starts both processes. The page reads the catalog through a same-origin proxy (`/backend/...` on the web app, forwarded to the API). Stop both with Ctrl+C in that terminal.

Run one side only:

```bash
npm run dev:api
npm run dev:web
```

Checks:

```bash
npm run check
npm run typecheck
npm run lint
```

`npm run check` fails if a story lists the same source twice, an excerpt is too long, a full-text field is present, or a political-lean field is present. It also runs the feed parser and clustering tests. Those tests use fixture XML and do not call the network.

### Public feeds

The repository-root `sources.yaml` is operator config. The committed file is `mode: feeds` with `roster: editorial`, so `npm run dev` polls only the public RSS and Atom URLs recorded for default outlets in `docs/sources.yaml`. Outlets with no recorded public supply stay in the coverage table as 無法核對. `sources.example.yaml` shows a self-hosted shape with fictional `example.com` URLs. Set `mode: sample` to serve the fictional Hilltown catalog without fetching.

To poll feeds you choose, remove `roster: editorial`, copy what you need into `sources.yaml`, replace the placeholder URLs with public RSS or Atom feeds, set `mode: feeds`, and restart the API. The default pace is every 12 minutes from 07:00 until 23:00 Asia/Hong_Kong, and every 60 minutes at night. A failed feed is recorded on `GET /v1/sources` and skipped. The poller does not scrape HTML.

Each story in `GET /v1/catalog` lists every configured source as 已見 (seen), 未見 (not seen), or 無法核對 (could not verify). An outlet with no public RSS stays in that table. Advertorials are left out of the public catalog; `GET /v1/review` shows them to the operator.

Source type is one of `government`, `public_broadcaster`, `commercial_broadcaster`, `newspaper`, `digital_news_platform`, `independent_media`, or `aggregator`. Heat counts each type separately. Outlets that share a `group` count once unless `countSeparately` is true. If RTHK is on the list, the poller keeps only local Chinese and English news RSS (`clocal` and `elocal` on `rthk.hk`) and skips other language or regional feeds. The default editorial roster already records those two local feeds.

Ports `4318` (web) and `4317` (API) are the defaults. To move the API, set `API_PORT` in the shell and point the web app at it with `API_PROXY_TARGET` in `apps/web/.env.local`. See `.env.example`. You do not need an env file for the defaults.

### Clone, then open in VS Code or Cursor

```bash
git clone <repository-url>
cd <repository-folder>
```

Open the repository root, not the `apps/web` folder by itself. Workspaces and the shared types resolve from the root.

Visual Studio Code, if the `code` command is on your PATH:

```bash
code .
```

Cursor, if the `cursor` command is on your PATH:

```bash
cursor .
```

You can also launch either editor and choose File → Open Folder. When the folder opens, install the recommended extensions if you are asked: ESLint, and Tailwind CSS IntelliSense. That gives the team the same hints.

In the editor's terminal, from the repository root:

```bash
npm install
npm run dev
```

Leave that terminal running while you edit. The API reloads when you save `services/api/src/catalog.ts`. Refresh the browser to see catalog changes. The web app reloads on its own when you save a page component.

### Working together with git

A practical loop for a few people on one repository:

1. Pull the latest `main`.
2. Branch for the change: `git checkout -b yourname/short-topic` (lowercase).
3. Edit. Keep article bodies out of the repo.
4. Run `npm run check`, `npm run typecheck`, and `npm run lint`.
5. Commit, push the branch, and open a pull request for the others to read.

The Source Control panel in VS Code or Cursor does the same steps if you would rather not use the git CLI. Do not commit `node_modules`, `.next`, or a local `.env`.

To edit the sample, change `services/api/src/catalog.ts`. To poll public feeds, change `sources.yaml`. Read `CONTRIBUTING.md` before the first change. Each source needs an id, a name in Traditional Chinese and English, and one of the seven source types. Each coverage item needs the outlet's own headline, a short excerpt, a link, and a time.

### Repository layout

```
apps/web                 comparison page
services/api             catalog API and the sample data
packages/shared          shared types and heat counting
docs/architecture.md     short architecture note
CONTRIBUTING.md          how to change the repo
LICENSE                  MIT (change the copyright line if you want)
```

### If something does not start

- `npm install` and `npm run dev` are run from the repository root.
- If the page says it cannot load the catalog, the API is not running, or it is on a different port. http://127.0.0.1:4317/health should return `{"ok":true}`.
- If a port is already taken, change `API_PORT` and `API_PROXY_TARGET` as described in `.env.example`, and the web port in `apps/web/package.json` (`--port 4318`).
- If Traditional Chinese shows as empty boxes, install a Traditional Chinese font. Ubuntu: `sudo apt install fonts-noto-cjk`. macOS and Windows usually already have one. The page uses the system font stack, not a third-party font host.

### License

MIT. See `LICENSE`. The copyright line says "Parallel contributors" so you can replace it with a name later.

---

## 中文

### 這個專案想做什麼

讀者應該可以：

- 把同一則新聞的原標題並排看，說法不同時也照原標題放
- 看一句短摘，並打開原頁
- 看出已接入的來源裡，誰報了、誰沒報
- 熱度按來源類型分開計：政府機關、公共廣播、商業廣播、報紙、數碼新聞平台、獨立媒體、轉載／聚合

做法取自兩類已經在用的工具，但不沿用它們的名字。一類把同一題收成一組，說法不同時把原標題並排。另一類把同一來源的重複稿合併，熱度按來源計、不按轉載次數計，摘要連回原文，廣告稿不計入。

這一版也留下「一天只在早上出一次」時容易漏掉的位置。官方稿不該蓋過其他類型，所以熱度按類型拆開，不合成一個總分，也不做排名。白天的稿應該能跟早上的稿放在一起。公開 RSS／Atom 接法寫在「公開 feed」。預設讀者頁使用編輯名單上的公開供應。

### 這一版有什麼

- `apps/web`：Next.js 頁面，顯示樣本同題
- `services/api`：小型 TypeScript API，提供目錄
- `packages/shared`：網頁和 API 共用的型別
- `docs/architecture.md`：各部份怎麼接，以及我們不存什麼

預設目錄來自編輯名單上的公開 feed。測試用的樣本媒體仍是虛構的山城市，連結指向 `example.com`，只是佔位。

### 這一版故意不做的事

- 不標左／右、藍／綠，或其他政治傾向分數
- 不存、不轉載全文。只留標題、短摘、短摘要、並列的原句，和連結。摘要不能代替原文，說法對照也不挑選一個版本
- 不做帳號、付款，或代管服務
- 不做任何繞過網路限制的工具
- 不抓網頁，也不做熱點榜。公開 RSS／Atom 輪詢是可選的，而且只用 `sources.yaml` 裡你列出的 feed

### 在本機跑

安裝 [Node.js](https://nodejs.org/) 20 或更新版本。用 `node -v` 確認。

在儲存庫根目錄執行（就是含有 `apps` 和 `services` 的那一層，不要只進 `apps/web`）：

```bash
npm install
npm run dev
```

然後打開：

- 網頁：http://127.0.0.1:4318
- API 健康檢查：http://127.0.0.1:4317/health
- API 目錄：http://127.0.0.1:4317/v1/catalog

`npm run dev` 會同時啟動兩邊。頁面經由同源代理讀目錄（網頁上的 `/backend/...` 轉到 API）。在該終端機按 Ctrl+C 可同時停止。

只開一邊：

```bash
npm run dev:api
npm run dev:web
```

檢查：

```bash
npm run check
npm run typecheck
npm run lint
```

`npm run check` 會在這些情況失敗：同一題裡同一來源出現兩次、短摘太長、放了全文欄位，或放了政治傾向欄位。它也會跑 feed 解析和歸類測試。那些測試用庫內的 XML 樣本，不會連上網路。

### 公開 feed

倉庫根目錄的 `sources.yaml` 是自架者的設定。庫裡的檔是 `mode: feeds` 且 `roster: editorial`，所以 `npm run dev` 只輪詢 `docs/sources.yaml` 裡預設出口已記錄的公開 RSS 或 Atom。沒有公開供應的出口仍留在覆蓋表，狀態是無法核對。`sources.example.yaml` 用虛構的 `example.com` 網址示範自行架設的格式。把 `mode` 設成 `sample` 可改回虛構山城目錄，並且不抓取。

要輪詢你自己的 feed，刪去 `roster: editorial`，把需要的段落抄進 `sources.yaml`，把佔位網址換成公開的 RSS 或 Atom，把 `mode` 設成 `feeds`，然後重開 API。預設在香港時間 07:00 至 23:00 每 12 分鐘一次，夜間每 60 分鐘。失敗的 feed 記在 `GET /v1/sources`，然後略過。輪詢不會改去抓網頁。

`GET /v1/catalog` 的每一題都會把每個已設定的來源標成已見、未見或無法核對。沒有公開 RSS 的來源仍留在這張表上。廣告稿不進公開目錄；`GET /v1/review` 才給自架者看。

來源類型是 `government`、`public_broadcaster`、`commercial_broadcaster`、`newspaper`、`digital_news_platform`、`independent_media` 或 `aggregator`。熱度按類型分開計。同一個 `group` 的來源預設只計一次，除非設了 `countSeparately`。若名單裡有港台，輪詢只保留 `rthk.hk` 上本地中文和英文新聞 RSS（路徑含 `clocal` 或 `elocal`），其他語言或地區 feed 會略過。預設編輯名單已記下那兩條本地 feed。

預設連接埠是網頁 `4318`、API `4317`。要改 API 連接埠，在殼層設定 `API_PORT`，並在 `apps/web/.env.local` 用 `API_PROXY_TARGET` 指過去。見 `.env.example`。用預設值時不必建 env 檔。

### 克隆後用 VS Code 或 Cursor 打開

```bash
git clone <repository-url>
cd <repository-folder>
```

請打開儲存庫根目錄，不要只開 `apps/web`。workspace 和共用型別是從根目錄解析的。

若 `code` 已在 PATH 上，用 Visual Studio Code：

```bash
code .
```

若 `cursor` 已在 PATH 上，用 Cursor：

```bash
cursor .
```

也可以先打開編輯器，再選「檔案 → 開啟資料夾」。如果提示安裝建議擴充功能，裝上 ESLint 和 Tailwind CSS IntelliSense，隊友會看到同一套提示。

在編輯器終端機、於根目錄執行：

```bash
npm install
npm run dev
```

改檔時讓這個終端機繼續跑。儲存 `services/api/src/catalog.ts` 後 API 會重載，瀏覽器重新整理就能看到目錄變化。改頁面元件時，網頁會自己重載。

### 用 git 一起改

幾個人共用一個儲存庫時，可以這樣循環：

1. 先拉最新的 `main`。
2. 為這次修改開分支：`git checkout -b yourname/short-topic`（全小寫）。
3. 修改。不要把新聞全文放進儲存庫。
4. 跑 `npm run check`、`npm run typecheck`、`npm run lint`。
5. 提交、推上分支，開 pull request 給其他人看。

不想用指令的話，用 VS Code 或 Cursor 的原始檔控制面板也可以。不要提交 `node_modules`、`.next` 或本機的 `.env`。

要換樣本裡的來源，編輯 `services/api/src/catalog.ts`。要接公開 feed，改 `sources.yaml`。第一次改之前先看 `CONTRIBUTING.md`。每個來源要有 id、中英文名稱，以及七種來源類型之一。每則報道要有該來源自己的標題、短摘、連結和時間。

### 目錄

```
apps/web                 對照頁
services/api             目錄 API 和樣本資料
packages/shared          共用型別和熱度計算
docs/architecture.md     簡短架構說明
CONTRIBUTING.md          怎麼改這個儲存庫
LICENSE                  MIT（版權行可以之後再改）
```

### 如果開不起來

- `npm install` 和 `npm run dev` 要在儲存庫根目錄執行。
- 如果頁面說讀不到目錄，代表 API 沒在跑，或跑在別的連接埠。http://127.0.0.1:4317/health 應該回傳 `{"ok":true}`。
- 如果連接埠被佔用，依 `.env.example` 改 `API_PORT` 和 `API_PROXY_TARGET`，網頁連接埠在 `apps/web/package.json` 的 `--port 4318`。
- 如果繁體中文變成空白方塊，請安裝繁體中文字型。Ubuntu：`sudo apt install fonts-noto-cjk`。macOS 和 Windows 通常已經有。頁面用系統字型，不向第三方字型站要字。

### 授權

MIT，見 `LICENSE`。版權行目前寫 "Parallel contributors"，方便以後改成你的名字。
