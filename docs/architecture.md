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

The browser opens the Next.js app. The page fetches `/backend/v1/catalog`. Next.js forwards that to `GET /v1/catalog` on the API. The API loads a `Catalog` through a `CatalogAdapter`. The default adapter is `FeedCatalogAdapter`, which polls the public feeds recorded for default outlets in `docs/sources.yaml`. `StaticCatalogAdapter` returns the fictional sample when `sources.yaml` says `mode: sample`.

The web app does not talk to news sites. In sample mode the API does not either. In feeds mode it requests the public RSS/Atom URLs recorded for those outlets, and the recorded public listing pages where no RSS is recorded. It stores metadata, not article bodies. There is no database server and no account. A local JSON file under `data/` holds feed metadata when feeds are on.

### What a record holds

| Record | Fields |
| --- | --- |
| Source | id, name in zh-Hant and English, source type, homepage URL |
| Story | id, title, short summary, updated time, coverage items, filtered items |
| Coverage item | source id, original headline, short excerpt, original URL, publish time |
| Filtered item | source id, reason `advertorial`, headline, URL, publish time |

There is no article-body field. `npm run check` rejects body-like names (`body`, `fullText`, `articleBody`, `articleText`) and excerpts over 280 characters. Summaries are capped at 600 characters. The summary on the page is orientation for the sample. It is not a substitute for the originals.

### Source types and heat

Eight types, each counted on its own:

- `government`
- `public_broadcaster`
- `commercial_broadcaster`
- `newspaper`
- `digital_news_platform`
- `independent_media`
- `international_media`
- `aggregator` (轉載／聚合)

Heat is computed by `heatByType`, not stored. The numbers are counts, not a hot-topics board. The default event list is ordered separately, and that order is not shown as a score. The list score is media outlet count × 0.5^(age hours / 18). The outlet count uses the same rule as the two-outlet list: the same group counts once, and government releases and aggregators do not count. Government heat weight stays 0.25, and a pure reprint stays weight 0. A source on a story counts once. Outlets that share a `group` in `sources.yaml` count once together, unless that outlet sets `countSeparately`. A government item increments `government` only. The counts are not collapsed into a single score.

There is no lean, spectrum, left/right, or blue/green field. The check rejects those names.

### Covered, missing, filtered

`GET /v1/catalog` adds `coverage` on each story, one row per configured source:

- **已見 / seen:** this story has that source's original headline.
- **未見 / not_seen:** that source was checked successfully and has no coverage item. This is not a claim that the outlet did no reporting.
- **無法核對 / unverified:** the feed failed, has not been polled, was skipped, or the result was inconclusive. A failed or skipped fetch is never labelled 未見. An outlet with no public RSS stays in the table as 無法核對.

Sources you never configured do not appear.

Advertorials are not in the public catalog. `GET /v1/review` is the operator path and still lists filtered items with reason `advertorial`. Markers and hand-labelled URLs in `sources.yaml` are hints, not a classifier.

### What is deliberately not here yet

`CatalogAdapter.load()` still returns the public catalog: headlines, short excerpts, and links. With `sources.yaml` set to `mode: sample`, that catalog is the fictional Hilltown file and nothing is fetched.

The committed default is `mode: feeds` with `roster: editorial`. The API then maps default outlets from `docs/sources.yaml` and polls the public RSS/Atom URLs recorded there, plus recorded public listing pages where no RSS is recorded. It does not invent feed addresses. Outlets with no recorded public supply stay in the coverage table as 無法核對. A self-hoster can list other public feeds in `sources.yaml` without `roster: editorial`. The default interval is 12 minutes from 07:00 until 23:00 Asia/Hong_Kong, and 60 minutes at night. A failed feed is recorded and skipped. A feed URL that does not return RSS or Atom is not scraped as an article page. Relative item links are resolved against the feed URL. If 香港電台 / RTHK is configured, only local Chinese and English news RSS paths (`clocal`, `elocal` on `rthk.hk`) are requested; other language and regional feeds are skipped.

Clustering groups items that share distinctive title words inside a time window, and collapses reprints from the same source so they cannot add a second heat count. It will miss paraphrases. A feed story's summary is cleaned text from that feed's description, summary, or a short content snippet. When those texts materially differ, the summary is left empty instead of merged. `GET /v1/events/:id` copies differing headlines and excerpts into `claims`, each linked to the original. The sample stories keep their existing summaries. There is no hot-topics board.

Not built:

- a hot-topics board
- a perfect advertorial classifier
- rewriting a feed summary into another language and presenting it as the source text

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

瀏覽器打開 Next.js。頁面讀 `/backend/v1/catalog`。Next.js 把它轉到 API 的 `GET /v1/catalog`。API 經由 `CatalogAdapter` 載入一份 `Catalog`。預設接頭是 `FeedCatalogAdapter`，輪詢 `docs/sources.yaml` 裡預設出口已記錄的公開 feed。`sources.yaml` 設成 `mode: sample` 時，才用 `StaticCatalogAdapter` 回傳虛構樣本。

網頁不連新聞網站。樣本模式時 API 也不連。feed 模式請求已記錄的公開 RSS／Atom；沒有 RSS 時，讀已記下的公開列表頁。只存元資料，不存正文。沒有資料庫伺服器，也沒有帳號。feed 開啟時，元資料寫在 `data/` 下的本機 JSON。

### 一筆資料裡有什麼

| 紀錄 | 欄位 |
| --- | --- |
| 來源 | id、繁中和英文名稱、來源類型、首頁網址 |
| 同題 | id、標題、短摘要、更新時間、報道項目、被排除項目 |
| 報道項目 | 來源 id、原標題、短摘、原頁網址、發稿時間 |
| 被排除項目 | 來源 id、理由 `advertorial`、標題、網址、發稿時間 |

沒有正文欄位。`npm run check` 會拒絕像正文的名稱（`body`、`fullText`、`articleBody`、`articleText`），也會拒絕超過 280 字的短摘。摘要上限 600 字。頁面上的摘要只是幫讀者看懂這則樣本，不能代替原文。

### 來源類型和熱度

八種，各自計數：

- `government` 政府機關
- `public_broadcaster` 公共廣播
- `commercial_broadcaster` 商業廣播
- `newspaper` 報紙
- `digital_news_platform` 數碼新聞平台
- `independent_media` 獨立媒體
- `international_media` 國際媒體
- `aggregator` 轉載／聚合

熱度由 `heatByType` 現算，不另外存。這是分類型的次數，不是排序，也不是熱點榜。一題裡每個來源只計一次。`sources.yaml` 裡同一 `group` 的來源預設合起來只計一次，除非該來源設了 `countSeparately`。政府稿只加在 `government`。這些數字不合成一個總分。

沒有傾向、光譜、左／右或藍／綠欄位。檢查會拒絕這些名稱。

### 有報、未見、已排除

`GET /v1/catalog` 在每一題加上 `coverage`，每個已設定的來源一行：

- **已見（seen）：** 這題有該來源自己的原標題。
- **未見（not_seen）：** 已成功核對，這題沒有報道項目。這不是斷言對方沒有採訪。
- **無法核對（unverified）：** feed 失敗、還沒輪詢、被略過，或結果不足以判斷。失敗或略過的抓取不會標成未見。沒有公開 RSS 的來源仍留在表上，狀態是無法核對。

沒有寫進設定的媒體不會出現。

廣告稿不進公開目錄。`GET /v1/review` 是自架者的審閱路徑，仍會列出理由為 `advertorial` 的項目。`sources.yaml` 裡的標記和人手網址只是提示，不是分類器。

### 這一版故意還沒有的東西

`CatalogAdapter.load()` 仍回傳公開目錄：標題、短摘和連結。`sources.yaml` 設成 `mode: sample` 時，目錄就是虛構的山城樣本，不會出去抓取。

庫裡的預設是 `mode: feeds` 且 `roster: editorial`。API 會把 `docs/sources.yaml` 的預設出口對上，輪詢該檔已記錄的公開 RSS／Atom；沒有 RSS 時，讀已記下的公開列表頁。不捏造 feed 位址。沒有公開供應的出口仍留在覆蓋表，狀態是無法核對。自行架設者可以不設 `roster: editorial`，改在 `sources.yaml` 列出自己的公開 feed。預設在香港時間 07:00 至 23:00 每 12 分鐘一次，夜間 60 分鐘。失敗的 feed 會記下來並略過。feed 網址若不是 RSS 或 Atom，不會改去抓文章頁。相對路徑的項目連結會按 feed 網址補成完整網址。若設定了香港電台，只會請求 `rthk.hk` 上路徑含 `clocal` 或 `elocal` 的本地中文和英文新聞 RSS，其他語言和地區 feed 會略過。

歸類用標題裡的特點詞，並把同一來源的轉載收成一則，避免熱度多計一次。說法差很遠、標題對不上的稿會分不開。feed 題目的摘要取自該 feed 的 description、summary，或很短的內容片段；那些文字有實質差別時，摘要留空，不合併成一段。`GET /v1/events/:id` 在標題或短摘有實質差別時，把原句放進 `claims`，並連回原文。樣本仍用原來的摘要。沒有熱點榜。

預設事件列表可以排序，但不做熱點榜，也不在頁面上標名次或顯示分數。排序分數是：媒體來源數 × 0.5^(經過小時 / 18)。媒體來源數與兩間門檻相同：同一集團算一間，政府稿和轉載／聚合不計。政府稿熱度權重仍是 0.25，純轉載權重仍是 0。分數只決定列表次序。

還沒做的：

- 熱點榜
- 一個可靠的廣告稿分類器
- 把 feed 摘要改寫成另一種語言，並當成來源原文

### 自託管這一版

在你自己的機器上跑兩個行程：

```bash
npm install
npm run dev
```

不需要付費主機、網域或帳號。可選的連接埠寫在 `.env.example`。換掉樣本時，把真實文章網址放在項目上，正文留在原站。
