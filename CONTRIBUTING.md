# Contributing

並報 Parallel is a small starter. The useful contribution is a clear change that another person can run, not a larger platform.

This file is in English first, then 中文.

---

## English

### Setup

Follow the root `README.md`. Clone the repository, open the **root** folder in VS Code or Cursor, then from that folder:

```bash
npm install
npm run dev
```

The reader page is http://127.0.0.1:4318.

### Branches and review

1. Update `main`: `git switch main` and `git pull`.
2. Create a lowercase branch: `git checkout -b yourname/short-topic`.
3. Keep the branch to one topic.
4. Before you push, run:

```bash
npm run check
npm run typecheck
npm run lint
```

5. Push and open a pull request. Say what you changed and how you ran it. If you touched the page, say what you clicked.

Use the Source Control panel in VS Code or Cursor if you prefer it to the git CLI. Do not commit `node_modules`, `.next`, or `.env` files. `.env.example` stays.

### Where things go

| Change | Place |
| --- | --- |
| Sample sources, headlines, excerpts, links | `services/api/src/catalog.ts` |
| Operator RSS/Atom config | `sources.yaml`. Default `roster: editorial` reads `docs/sources.yaml`. `sources.example.yaml` is a fictional self-host shape |
| Rules the catalog must follow | `services/api/src/invariants.ts` |
| Shared types, heat counting | `packages/shared/src/index.ts` |
| HTTP API | `services/api/src/index.ts` |
| Page layout and copy | `apps/web/src/components/`, `apps/web/src/lib/copy.ts` |

Put a new source adapter behind `CatalogAdapter` in `packages/shared`. Keep `StaticCatalogAdapter` working so `mode: sample` still shows the fictional sample. The committed default is `mode: feeds` with `roster: editorial`.

### Catalog rules

- Source type is only `government`, `public_broadcaster`, `commercial_broadcaster`, `newspaper`, `digital_news_platform`, `independent_media`, `international_media`, or `aggregator`.
- Do not add political-lean or spectrum fields. `npm run check` rejects names such as `lean` and `spectrum`.
- Do not paste a full article into the catalog, a commit, or a fixture. An excerpt must stay at or under 280 characters in each language.
- One source appears once per story. Merge duplicates instead of listing them twice.
- An advertorial is a `filtered` item with reason `advertorial`. It is not also a coverage item.
- Give every reader-facing string both Traditional Chinese and English.
- The current sample is fictional and its links are `example.com` placeholders. Keep new sample text clearly fictional, or replace a placeholder with a real URL without copying the article body into git.

Adding a source:

1. Add a `sources` entry with `id`, `name.zhHant`, `name.en`, `type`, and `homepage`.
2. Add an `items` entry on a story with that `sourceId`, the outlet's headline, a short excerpt, `url`, and `publishedAt`.
3. Run `npm run check`.
4. Refresh http://127.0.0.1:4318.

### Working with people

Comment on the change, not on the person. Disagree in the pull request and leave the thread readable for the next person. The team is small; a short note beats a long argument.

### Out of scope for this starter

Do not add accounts, payments, a hosted deploy, political scoring, full-text storage, or anything for bypassing network restrictions. Those are product decisions for later, and the last three are outside this project.

---

## 中文

### 準備

照根目錄的 `README.md`。克隆儲存庫，用 VS Code 或 Cursor 打開**根目錄**，然後在那個資料夾執行：

```bash
npm install
npm run dev
```

讀者頁是 http://127.0.0.1:4318。

### 分支和審閱

1. 更新 `main`：`git switch main`，然後 `git pull`。
2. 開全小寫分支：`git checkout -b yourname/short-topic`。
3. 一條分支只做一件事。
4. 推上去之前先跑：

```bash
npm run check
npm run typecheck
npm run lint
```

5. 推上分支並開 pull request。寫明改了什麼、你怎麼跑過。如果動到頁面，寫你點了什麼。

比較習慣用面板的話，用 VS Code 或 Cursor 的原始檔控制。不要提交 `node_modules`、`.next` 或 `.env`。`.env.example` 要留在版本庫裡。

### 東西放哪裡

| 改什麼 | 放哪 |
| --- | --- |
| 樣本來源、標題、短摘、連結 | `services/api/src/catalog.ts` |
| 自架者的 RSS／Atom 設定 | `sources.yaml`。預設 `roster: editorial` 讀 `docs/sources.yaml`。`sources.example.yaml` 是虛構的自架格式 |
| 目錄必須遵守的規則 | `services/api/src/invariants.ts` |
| 共用型別、熱度計算 | `packages/shared/src/index.ts` |
| HTTP API | `services/api/src/index.ts` |
| 頁面版面和文案 | `apps/web/src/components/`、`apps/web/src/lib/copy.ts` |

新的來源接頭實作 `packages/shared` 裡的 `CatalogAdapter`。請維持 `StaticCatalogAdapter` 可用，讓 `mode: sample` 仍然看得到虛構樣本。庫裡的預設是 `mode: feeds` 且 `roster: editorial`。

### 目錄規則

- 來源類型只限 `government`、`public_broadcaster`、`commercial_broadcaster`、`newspaper`、`digital_news_platform`、`independent_media`、`international_media`、`aggregator`。
- 不要加政治傾向或光譜欄位。`npm run check` 會拒絕 `lean`、`spectrum` 這類名稱。
- 不要把新聞全文貼進目錄、提交或測試資料。每種語言的短摘不得超過 280 字。
- 同一題裡，一個來源只出現一次。重複稿請合併，不要列兩次。
- 廣告稿放在 `filtered`，理由是 `advertorial`。不要同時又放進報道清單。
- 給讀者看的字串要同時有繁體中文和英文。
- 目前的樣本是虛構的，連結是 `example.com` 佔位。新的樣本文字請維持明顯虛構；若改成真實網址，不要把正文複製進 git。

新增來源：

1. 在 `sources` 加入 `id`、`name.zhHant`、`name.en`、`type`、`homepage`。
2. 在某一題的 `items` 加入該 `sourceId`、該來源自己的標題、短摘、`url`、`publishedAt`。
3. 跑 `npm run check`。
4. 重新整理 http://127.0.0.1:4318。

### 跟人合作

評論針對修改，不針對人。意見不同就寫在 pull request 裡，讓下一個人還讀得懂。人少，短記一筆就好。

### 這一版不做

不要加帳號、付款、代管部署、政治傾向分數、全文儲存，或任何繞過網路限制的東西。前幾項是以後才要決定的產品問題，後三項不屬於這個專案。
