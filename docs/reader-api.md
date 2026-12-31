# Reader API

The reader uses the routes below. `GET /v1/catalog` is unchanged and still uses camelCase.

Localized names stay `{ "zhHant", "en" }`. Newer record fields use snake_case.

This cut leads with original headlines and a coverage table. `summary` is a short summary with links back to the originals. `claims` lists the outlets' own wording when those lines materially differ, and is empty when they do not. This response does not add a display title or a heat ranking.

## Routes

| Method | Path | Body |
| --- | --- | --- |
| GET | `/v1/catalog` | public catalog, including three-state `coverage` |
| GET | `/v1/sources` | operator view from the catalog or `sources.yaml` (`mode`, `sources`, `feeds`). Unchanged. |
| GET | `/v1/events` | `{ "events", "sources" }` projected from that same catalog |
| GET | `/v1/events/:id` | `ReaderEventDetail` |
| GET | `/v1/events/:id/filtered` | filtered advertorials for that event. Not included in the event list or the detail payload. |
| GET | `/v1/filtered` | every filtered advertorial on this instance, for the operator settings page. |
| PATCH | `/v1/sources/:id` | name, type, or enabled override for an id that already exists. Does not edit `sources.yaml`. |
| DELETE | `/v1/source-settings` | clears those overrides |

PATCH and DELETE write `data/reader-source-settings.json` on the API machine. That file is gitignored. It is not a second source list. There is no account on these routes.

## What the catalog already has

Headlines, excerpts, links, `publishedAt`, source id, name, publishing form, and `language`.

## Draft fields the catalog does not store

These live in `services/api/src/reader-draft.ts` until a fetcher exists. They are sample values.

| Field | Meaning |
| --- | --- |
| `discovered_at` | Sample receipt time when the catalog has none. Distinct from `published_at`. Null in feed mode. |
| `enabled` | Reader override. Default true. Does not add a source. |
| `last_fetch_success_at` | From the poller when `mode` is `feeds`. Otherwise a sample fixture. |
| `last_fetch_failure_at` | From the poller's last failed attempt when `mode` is `feeds`. Otherwise a sample fixture. |

`published_at` on the reader is the catalog's `publishedAt`.

## Headlines

`title` is a string in `language` (`zh-Hant` or `en`). An English-language source is sent as its English headline. The reader does not replace that headline with a translation.

`zh_summary` is a Traditional Chinese summary for an English-language source, copied from that item's excerpt when the text is already Chinese. It is null when there is no reliable Traditional Chinese summary. Chinese sources send null.

`zh_translation` is a Traditional Chinese translation of an English original. It is labeled as a translation on the reader pages. It is null when the text is not English, or when the local translator cannot produce a usable translation. The translation does not replace the English original.

List previews are the three latest original headlines by `published_at`. The detail table lists every seen headline, earliest first.

## Coverage

`by_type` always has the catalog keys: `government`, `public_broadcaster`, `commercial_broadcaster`, `newspaper`, `digital_news_platform`, `independent_media`, `international_media`, `aggregator`.

Each row status is the catalog state: `seen`, `not_seen`, or `unverified`. In sample mode every configured source counts as checked, so a missing item is `not_seen`. In feeds mode a failed, skipped, or not-yet-polled feed is `unverified`, never `not_seen`.

`total` counts enabled sources on this instance, minus advertorials filtered out of that event. Those items are not in `headlines`, not in `coverage`, and not in the list previews. `not_seen` only means this instance has not received the item. A general reader loads them only from `GET /v1/events/:id/filtered` after opening the advanced option. Operators and self-hosters can read `GET /v1/filtered`. Neither route stores article text.

## Summary and claims

- `summary`: the catalog summary. Both strings empty means there is no single usable summary, so the page does not invent one. The summary block links each seen headline back to its original URL.
- `claims`: `{ id, text, source_ids }` when headlines or excerpts materially differ. `text` is copied from that outlet's headline or excerpt. The list is empty when they do not materially differ. There is no verdict.

## Settings patch

Accepted fields: `name` (both languages, required together), `type` (one of the listed forms), `enabled` (boolean).

Rejected: empty body, a type outside the listed forms, and `lean`, `spectrum`, `politicalLean`, `leftRight`, `blueGreen`, `body`, `fullText`, `articleBody`, `articleText`.

A disabled source leaves the denominator. Fetch times are not editable on this route.

---

## 中文

讀者頁用下列路由。`GET /v1/catalog` 不變，仍是 camelCase。

名稱仍是 `{ "zhHant", "en" }`。較新的紀錄欄位用 snake_case。

這一版以原標題和覆蓋表為主。`summary` 是連回原文的短摘要。`claims` 在原句有實質差別時列出各來源自己的字句，沒有實質差別時是空的。這裡不加站方標題，也不加熱點榜。

## 路由

| 方法 | 路徑 | 主體 |
| --- | --- | --- |
| GET | `/v1/catalog` | 公開目錄，含三態 `coverage` |
| GET | `/v1/sources` | 目錄或 `sources.yaml` 的營運視圖（`mode`、`sources`、`feeds`）。不改。 |
| GET | `/v1/events` | 從同一份目錄投影的 `{ "events", "sources" }` |
| GET | `/v1/events/:id` | `ReaderEventDetail` |
| GET | `/v1/events/:id/filtered` | 該則已過濾的軟文。不在事件列表，也不在詳情主體裡。 |
| GET | `/v1/filtered` | 這個執行個體全部已過濾軟文，供來源設定頁使用。 |
| PATCH | `/v1/sources/:id` | 只覆寫已經存在的來源的名稱、類型或啟用狀態。不改 `sources.yaml`。 |
| DELETE | `/v1/source-settings` | 清除那些覆寫 |

PATCH 和 DELETE 寫入 `data/reader-source-settings.json`。該檔不進 git，也不是另一份來源名單。這些路由沒有帳號。

## 目錄裡已經有的

標題、短摘、連結、`publishedAt`、來源 id、名稱、發布形式、`language`。

## 目錄還沒有、先用草稿補上的欄位

在有抓稿程式之前，這些值放在 `services/api/src/reader-draft.ts`。它們是樣本。

| 欄位 | 意思 |
| --- | --- |
| `discovered_at` | 目錄沒有收到時間時，樣本用的收到時間。不同於 `published_at`。feeds 模式為 null。 |
| `enabled` | 讀者覆寫。預設 true。不能新增來源。 |
| `last_fetch_success_at` | `feeds` 模式來自輪詢。否則是樣本草稿。 |
| `last_fetch_failure_at` | `feeds` 模式來自輪詢的上次失敗。否則是樣本草稿。 |

讀者介面上的 `published_at` 就是目錄的 `publishedAt`。

## 標題

`title` 是 `language`（`zh-Hant` 或 `en`）下的原標題字串。英文來源送出英文原標題。讀者介面不以譯文代替這則原標題。

`zh_summary` 是英文來源的繁體中文摘要，只在短摘本來就是中文時，從該則短摘抄過來。沒有可靠的繁體摘要時是 null。中文來源送 null。

`zh_translation` 是英文原文的繁體中文翻譯。讀者頁會標明這是翻譯，不是來源自己的中文標題。原文不是英文，或本機翻譯做不出可用譯文時，這個欄位是 null。翻譯不會取代英文原文。

列表預覽是按 `published_at` 最新的三則原標題。詳情表列出全部已見標題，由早到晚。

## 覆蓋

`by_type` 使用目錄的鍵：`government`、`public_broadcaster`、`commercial_broadcaster`、`newspaper`、`digital_news_platform`、`independent_media`、`international_media`、`aggregator`。

每一列的狀態就是目錄的三態：`seen`、`not_seen`、`unverified`。sample 模式把已設定的來源都當成已核對，所以沒有稿件是 `not_seen`。feeds 模式裡，失敗、略過或尚未輪詢是 `unverified`，不會寫成 `not_seen`。

`total` 是這個執行個體已啟用的來源，再扣掉該題被濾掉的軟文。那些項目不在 `headlines`、不在 `coverage`、也不在列表預覽裡。`not_seen` 只表示這個執行個體尚未收到。一般使用者要打開進階選項，才會讀 `GET /v1/events/:id/filtered`。營運者與自行架設者可讀 `GET /v1/filtered`。兩條路由都不存放全文。

## 摘要和說法

- `summary`：目錄裡的摘要。兩種語言都是空字串時，表示沒有可共用的摘要，頁面不會另寫一句。摘要區會把每則已見標題連回原文網址。
- `claims`：標題或短摘有實質差別時，用 `{ id, text, source_ids }`。`text` 抄自該來源的原標題或短摘。沒有實質差別時，清單是空的。沒有結論。

## 設定補丁

接受的欄位：`name`（兩種語言要一起給）、`type`（已列出的形式之一）、`enabled`（布林）。

拒絕：空主體、已列出形式以外的類型，以及 `lean`、`spectrum`、`politicalLean`、`leftRight`、`blueGreen`、`body`、`fullText`、`articleBody`、`articleText`。

停用的來源離開分母。這條路由不能改抓取時間。
