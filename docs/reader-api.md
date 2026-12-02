# Reader API

The reader uses three routes. `GET /v1/catalog` is unchanged and still uses camelCase.

Localized names stay `{ "zhHant", "en" }`. Newer record fields use snake_case.

This cut leads with original headlines and a coverage table. `summary` and `claims` stay on the event so a later v0 change can fill the slots. This response does not add a display title or a heat ranking.

## Routes

| Method | Path | Body |
| --- | --- | --- |
| GET | `/v1/catalog` | public catalog, including three-state `coverage` |
| GET | `/v1/sources` | operator view from the catalog or `sources.yaml` (`mode`, `sources`, `feeds`). Unchanged. |
| GET | `/v1/events` | `{ "events", "sources" }` projected from that same catalog |
| GET | `/v1/events/:id` | `ReaderEventDetail` |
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

`title` is a string in `language` (`zh-Hant` or `en`). An English-language source is sent as its English headline. The reader does not send the other language as a stand-in.

List previews are the three latest original headlines by `published_at`. The detail table lists every seen headline, earliest first.

## Coverage

`by_type` always has the seven catalog keys: `government`, `public_broadcaster`, `commercial_broadcaster`, `newspaper`, `digital_news_platform`, `independent_media`, `aggregator`.

Each row status is the catalog state: `seen`, `not_seen`, or `unverified`. In sample mode every configured source counts as checked, so a missing item is `not_seen`. In feeds mode a failed, skipped, or not-yet-polled feed is `unverified`, never `not_seen`.

`total` counts enabled sources on this instance, minus advertorials filtered out of that event. Those items are not in `headlines`, not in `coverage`, and not in the list previews. `not_seen` only means this instance has not received the item.

## Slots left for later v0 work

- `summary`: the catalog summary. The page reserves a block and does not lead with it.
- `claims`: always `[]` here. Later records can use `{ id, text, source_ids }` when accounts differ.

## Settings patch

Accepted fields: `name` (both languages, required together), `type` (one of the seven forms), `enabled` (boolean).

Rejected: empty body, a type outside the seven forms, and `lean`, `spectrum`, `politicalLean`, `leftRight`, `blueGreen`, `body`, `fullText`, `articleBody`, `articleText`.

A disabled source leaves the denominator. Fetch times are not editable on this route.

---

## 中文

讀者頁用三條路由。`GET /v1/catalog` 不變，仍是 camelCase。

名稱仍是 `{ "zhHant", "en" }`。較新的紀錄欄位用 snake_case。

這一版以原標題和覆蓋表為主。`summary` 和 `claims` 留在事件上，供 v0 稍後填入預留區。這裡不加站方標題，也不加熱點榜。

## 路由

| 方法 | 路徑 | 主體 |
| --- | --- | --- |
| GET | `/v1/catalog` | 公開目錄，含三態 `coverage` |
| GET | `/v1/sources` | 目錄或 `sources.yaml` 的營運視圖（`mode`、`sources`、`feeds`）。不改。 |
| GET | `/v1/events` | 從同一份目錄投影的 `{ "events", "sources" }` |
| GET | `/v1/events/:id` | `ReaderEventDetail` |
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

`title` 是 `language`（`zh-Hant` 或 `en`）下的原標題字串。英文來源送出英文原標題。讀者介面不以另一種語言的譯文代替。

列表預覽是按 `published_at` 最新的三則原標題。詳情表列出全部已見標題，由早到晚。

## 覆蓋

`by_type` 使用目錄的七個鍵：`government`、`public_broadcaster`、`commercial_broadcaster`、`newspaper`、`digital_news_platform`、`independent_media`、`aggregator`。

每一列的狀態就是目錄的三態：`seen`、`not_seen`、`unverified`。sample 模式把已設定的來源都當成已核對，所以沒有稿件是 `not_seen`。feeds 模式裡，失敗、略過或尚未輪詢是 `unverified`，不會寫成 `not_seen`。

`total` 是這個執行個體已啟用的來源，再扣掉該題被濾掉的軟文。那些項目不在 `headlines`、不在 `coverage`、也不在列表預覽裡。`not_seen` 只表示這個執行個體尚未收到。

## 留給 v0 稍後的預留

- `summary`：目錄裡的摘要。頁面留一塊，不以它開頁。
- `claims`：這一版一定是 `[]`。稍後說法不一致時可以用 `{ id, text, source_ids }`。

## 設定補丁

接受的欄位：`name`（兩種語言要一起給）、`type`（七種形式之一）、`enabled`（布林）。

拒絕：空主體、七種形式以外的類型，以及 `lean`、`spectrum`、`politicalLean`、`leftRight`、`blueGreen`、`body`、`fullText`、`articleBody`、`articleText`。

停用的來源離開分母。這條路由不能改抓取時間。
