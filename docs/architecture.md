# Architecture

並報 Parallel is two processes and one shared type package. This note is the map for the starter. English first, then 中文.

## English

```mermaid
flowchart LR
  browser[Browser]
  web["apps/web :4318"]
  api["services/api :4317"]
  catalog["services/api/src/catalog.ts"]
  browser --> web
  web -->|"/backend/* proxy"| api
  api --> catalog
```

The browser opens the Next.js app. The page fetches `/backend/v1/catalog`. Next.js forwards that to `GET /v1/catalog` on the API. The API loads a `Catalog` through a `CatalogAdapter`. The only adapter today is `StaticCatalogAdapter`, which returns the sample file.

The web app does not talk to news sites. The API does not download articles. There is no database and no account.

### What a record holds

| Record | Fields |
| --- | --- |
| Source | id, name in zh-Hant and English, source type, homepage URL |
| Story | id, title, short summary, updated time, coverage items, filtered items |
| Coverage item | source id, original headline, short excerpt, original URL, publish time |
| Filtered item | source id, reason `advertorial`, headline, URL, publish time |

There is no article-body field. `npm run check` rejects body-like names (`body`, `fullText`, `articleBody`, `articleText`) and excerpts over 280 characters. Summaries are capped at 600 characters. The summary on the page is orientation for the sample. It is not a substitute for the originals.

### Source types and heat

Exactly four types:

- `government`
- `public_broadcaster`
- `newspaper`
- `independent_media`

Heat is computed by `heatByType`, not stored. Each source on a story counts once. A government item increments `government` only. The four numbers are not collapsed into a single score, so a stack of official releases cannot raise the independent-media count.

There is no lean, spectrum, left/right, or blue/green field. The check rejects those names.

### Covered, missing, filtered

- **Covered:** the story has a coverage item for that source id.
- **Did not cover:** the source is in the catalog, is not filtered on this story, and has no coverage item. Sources you never configured do not appear. The page can only speak about the catalog.
- **Filtered:** a same-topic item marked `advertorial`. It is shown in its own section. It is not coverage and it is not a miss. The sample filter is a hand-applied label. There is no classifier in this version.

### What is deliberately not here yet

`CatalogAdapter.load()` is the seam for a later importer (a feed you choose, a file you maintain, a manual desk). That importer should still return headlines, excerpts, and links only.

Not built, and not required to run the sample:

- fetching or polling sources
- clustering many articles into a story
- deciding that something is an advertorial
- a schedule, including a morning-only run

The sample publish times run from 07:40 to 16:40 (UTC+8) so the page is not shaped like a single 8:00 briefing. Nothing in the repo runs on a clock.

### Self-hosting this starter

Run both processes on a machine you control:

```bash
npm install
npm run dev
```

No paid host, domain, or account is required. Optional ports are listed in `.env.example`. When you replace the sample, put the real article URL on the item and keep the article body on the original site.

---

## 中文

```mermaid
flowchart LR
  browser[瀏覽器]
  web["apps/web :4318"]
  api["services/api :4317"]
  catalog["services/api/src/catalog.ts"]
  browser --> web
  web -->|"/backend/* 代理"| api
  api --> catalog
```

瀏覽器打開 Next.js。頁面讀 `/backend/v1/catalog`。Next.js 把它轉到 API 的 `GET /v1/catalog`。API 經由 `CatalogAdapter` 載入一份 `Catalog`。目前唯一的接頭是 `StaticCatalogAdapter`，它回傳樣本檔。

網頁不連新聞網站。API 不下載文章。沒有資料庫，也沒有帳號。

### 一筆資料裡有什麼

| 紀錄 | 欄位 |
| --- | --- |
| 來源 | id、繁中和英文名稱、來源類型、首頁網址 |
| 同題 | id、標題、短摘要、更新時間、報道項目、被排除項目 |
| 報道項目 | 來源 id、原標題、短摘、原頁網址、發稿時間 |
| 被排除項目 | 來源 id、理由 `advertorial`、標題、網址、發稿時間 |

沒有正文欄位。`npm run check` 會拒絕像正文的名稱（`body`、`fullText`、`articleBody`、`articleText`），也會拒絕超過 280 字的短摘。摘要上限 600 字。頁面上的摘要只是幫讀者看懂這則樣本，不能代替原文。

### 來源類型和熱度

正好四種：

- `government` 政府機關
- `public_broadcaster` 公共廣播
- `newspaper` 報紙
- `independent_media` 獨立媒體

熱度由 `heatByType` 現算，不另外存。一題裡每個來源只計一次。政府稿只加在 `government`。四個數字不合成一個總分，所以一疊官方新聞稿不會把獨立媒體的數字墊高。

沒有傾向、光譜、左／右或藍／綠欄位。檢查會拒絕這些名稱。

### 有報、未見、已排除

- **有報：** 這題有該來源的報道項目。
- **未見報道：** 來源在目錄裡、這題沒有把它排除、也沒有報道項目。你沒接入的媒體不會出現。頁面只能談論目錄裡的來源。
- **已排除：** 同一題、但標成 `advertorial` 的項目。單獨一個區塊顯示。既不是有報，也不是未見。樣本裡的排除是人手標的。這一版沒有分類器。

### 這一版故意還沒有的東西

`CatalogAdapter.load()` 是以後接來源的縫（你選的 feed、你維護的檔、人工編輯）。那個接頭仍然只該回傳標題、短摘和連結。

下面這些沒做，也不影響樣本運作：

- 抓取或輪詢來源
- 把許多文章收成一題
- 自動判斷廣告稿
- 排程，包括「只在早上跑一次」

樣本發稿時間從 07:40 排到 16:40（UTC+8），所以頁面不是一則八點早報的形狀。儲存庫裡沒有任何東西照時鐘跑。

### 自託管這一版

在你自己的機器上跑兩個行程：

```bash
npm install
npm run dev
```

不需要付費主機、網域或帳號。可選的連接埠寫在 `.env.example`。換掉樣本時，把真實文章網址放在項目上，正文留在原站。
