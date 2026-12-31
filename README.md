# 並報 Parallel

我們是來自大專院校的學生。並報把同一的新聞事件原本標題並排呈現，幫助讀者更容易，更仔細地觀察報章們想帶給讀者什麼的新聞內容。並把讀者帶回文章的主旨。

並報（Parallel）是一個志願開源的新聞對照項目，希望幫助讀者更仔細地觀察新聞。

這是 beta 測試 0.1 版本。如有漏洞或 bug，請見諒。

這個倉庫用來運作在自己的電腦上執行讀者頁。它不是已公開上線的網站。

[功能](#功能) · [畫面](#畫面) · [本機執行](#本機執行) · [自行架設來源](#自行架設來源) · [目錄](#目錄) · [文件](docs/README.md) · [貢獻者](#貢獻者) · [English](#english)

## 功能

- **同一事件歸類。** 把指向同一事件的報道收在一起，方便對照。
- **原標題並列。** 保留各來源自己的標題，不改寫成另一個標題。
- **差異標示。** 各家說法有出入時，標出彼此不同的詞句。
- **覆蓋。** 對已啟用的來源，標明已見、未見報道，或這次無法核對。
- **摘要連回原文。** 短摘要只整理已收到的內容，並連回原文。記住摘要不能代替原文。
- **自行架設。** 可以在本機執行，並改接自己的公開來源。

預設事件列表只收錄兩間或以上媒體已報道的事件。只有單一來源的報道留在單一來源列表。

## 畫面

以下是目前讀者頁的截圖，內容來自這個執行個體當時收到的公開報道。

![事件列表](docs/images/reader-home.png)

![事件頁：覆蓋、經過與原標題對照](docs/images/reader-detail.png)

![來源頁](docs/images/reader-sources.png)

## 本機執行

需要 [Node.js](https://nodejs.org/) 20 或更新版本。用 `node -v` 確認。

在倉庫根目錄執行，也就是同時看得到 `apps` 和 `services` 的那一層：

```bash
npm install
npm run dev
```

然後打開：

- 網頁：http://127.0.0.1:4318
- API 健康檢查：http://127.0.0.1:4317/health

`npm run dev` 會同時啟動網頁和 API。在該終端機按 Ctrl+C 可以一起停止。

只啟動其中一邊：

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

請用 VS Code 或 Cursor 打開倉庫根目錄，不要只打開 `apps/web`。

## 自行架設來源

預設設定在倉庫根目錄的 `sources.yaml`：`mode: feeds`，並且 `roster: editorial`。這時程式讀取 [`docs/sources.yaml`](docs/sources.yaml) 裡已記錄的公開供應，包括公開 RSS、Atom，以及沒有 RSS 時記下的公開列表頁。只保存標題、連結和時間，不保存全文。

讀不到的來源會留在覆蓋表，狀態是無法核對。程式不會繞過登入牆、付費牆、驗證頁或 HTTP 403。

若要改接自己的來源：

1. 刪去 `sources.yaml` 裡的 `roster: editorial`。
2. 參考 [`sources.example.yaml`](sources.example.yaml)，寫入你要讀的公開供應。
3. 保持 `mode: feeds`，然後重新啟動。

把 `mode` 設成 `sample` 時，讀者頁改用測試用的虛構樣本，並且不向外讀取。樣本不是真實新聞。

預設在香港時間 07:00 至 23:00 每 12 分鐘讀取一次，夜間每 60 分鐘一次。

## 目錄

```
apps/web                 讀者頁
services/api             目錄 API 與讀取
packages/shared          共用型別
docs/                    架構、API、來源名單與規劃紀錄
docs/sources.yaml        預設來源名單
sources.yaml             本機執行設定
sources.example.yaml     自行架設的格式示例
CONTRIBUTING.md          如何修改這個倉庫
LICENSE                  MIT
```

## 文件

- [文件目錄](docs/README.md)
- [架構](docs/architecture.md)
- [讀者 API](docs/reader-api.md)
- [貢獻方式](CONTRIBUTING.md)

## 授權

MIT。見 [LICENSE](LICENSE)。

## 貢獻者

- Grok Bot
- Grok Build
- Gemini

---

## English

We are students from tertiary institutions. Parallel places the original headlines of the same news event side by side, helping readers observe more easily and more carefully what news content the newspapers mean to give readers. It also brings readers back to the main point of the article.

Parallel is a volunteer, open-source news comparison project that aims to help readers observe the news more carefully.

This is beta test version 0.1. If there are vulnerabilities or bugs, please excuse them.

This repository is for running the reader on your own computer. It is not a public launch.

[What it is](#english) · [Features](#features) · [Screenshots](#screenshots) · [Run locally](#run-locally) · [Your own sources](#your-own-sources) · [Layout](#layout) · [Docs](#docs) · [License](#license) · [Contributors](#contributors) · [中文](#並報-parallel)

### Features

- **Same-event grouping.** Reports that point to the same event are kept together for comparison.
- **Original headlines side by side.** Each source keeps its own headline. The reader does not rewrite it into another headline.
- **Difference marks.** When accounts differ, the words that are not shared are marked.
- **Coverage.** For each enabled source, the reader shows seen, not seen, or could not verify this time.
- **Summaries that link back.** A short summary uses only received text and links to the original. Remember the summary does not replace the original.
- **Self-hosting.** You can run it locally and point it at your own public sources.

The default event list includes only events already reported by two or more media outlets. Reports from a single source stay on the single-source list. The page has no heat board.

### Screenshots

These are screenshots of the current reader pages. The text comes from public reports received by this instance at the time of capture.

![Event list](docs/images/reader-home-en.png)

![Event page: coverage, account, and original headlines](docs/images/reader-detail-en.png)

![Sources page](docs/images/reader-sources-en.png)

### Run locally

Install [Node.js](https://nodejs.org/) 20 or newer. Check with `node -v`.

From the repository root, the folder that contains both `apps` and `services`:

```bash
npm install
npm run dev
```

Then open:

- Web: http://127.0.0.1:4318
- API health: http://127.0.0.1:4317/health

`npm run dev` starts both the web app and the API. Press Ctrl+C in that terminal to stop both.

To start only one side:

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

Open the repository root in VS Code or Cursor, not only `apps/web`.

### Your own sources

The default config is the repository-root `sources.yaml`: `mode: feeds` and `roster: editorial`. The program then reads the public supply recorded in [`docs/sources.yaml`](docs/sources.yaml), including public RSS, Atom, and recorded public listing pages where no RSS is recorded. It stores titles, links, and times only. It does not store full article text.

A source that cannot be read stays on the coverage table as could not verify. The program does not bypass a login wall, a paywall, a verification page, or HTTP 403.

To use your own sources:

1. Remove `roster: editorial` from `sources.yaml`.
2. Follow [`sources.example.yaml`](sources.example.yaml) and list the public supply you want to read.
3. Keep `mode: feeds`, then restart.

When `mode` is `sample`, the reader uses the fictional sample kept for tests and does not fetch. The sample is not real news.

By default the reader fetches every 12 minutes from 07:00 until 23:00 Hong Kong time, and every 60 minutes at night.

### Layout

```
apps/web                 reader pages
services/api             catalog API and ingest
packages/shared          shared types
docs/                    architecture, API, source list, and planning notes
docs/sources.yaml        default source list
sources.yaml             local run config
sources.example.yaml     self-host format example
CONTRIBUTING.md          how to change this repository
LICENSE                  MIT
```

### Docs

- [Documentation index](docs/README.md)
- [Architecture](docs/architecture.md)
- [Reader API](docs/reader-api.md)
- [Contributing](CONTRIBUTING.md)

### License

MIT. See [LICENSE](LICENSE).

### Contributors

- Grok Bot
- Grok Build
- Gemini
