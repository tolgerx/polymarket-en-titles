# Polymarket English Titles (全语种英文盘口标题还原)

> Keep Polymarket's localized UI (中文 / 繁體中文 / 日本語 / 한국어 / Español / Français / Deutsch / Русский / العربية & all 16+ locales), while restoring **original English market titles, sub-market outcome names, and Rules**.

[中文说明](#中文说明) | [English](#english)

---

### Before / After 实测对比

![Jensen Huang out as NVIDIA CEO comparison](assets/compare_1_jensen_1280x800.png)

![Will P vs BQP be solved by comparison](assets/compare_2_p_vs_bqp_1280x800.png)

---

## 中文说明

### 为什么需要它？

Polymarket 官方多语言界面对盘口标题采用机器翻译，经常出现歧义甚至**意思完全相反**的严重误译——真金白银下单时极易买反：

| 英文原文 (Original) | 官方机翻 (Machine Translation) | 风险 |
|---|---|---|
| `Jensen Huang out as NVIDIA CEO again by...?` | **中文**: `Jensen Huang再次出任NVIDIA首席执行官... ？`<br>**日本語**: `Jensen Huangが再びNVIDIAのCEOに就任... ？`<br>**Русский**: `Дженсен Хуан снова стал генеральным директором NVIDIA...?` | **下台 / 出局**被翻成**再次上任**，方向完全相反 |
| `Will P vs BQP be solved by...?` | `P与BQP是否可以通过……来解决？` | 截止日期 `by...` 被错翻成方式状语 `通过……` |
| `OG vs Team Spirit` | `OG与团队精神` | 战队名 `Team Spirit` 被直译 |

本扩展/脚本让你**无需切换回全英文界面**：导航栏、买入/卖出按钮、金额、交易记录、页面提示依然保留你熟悉的母语，同时将所有**盘口标题、子市场选项名与规则正文**精准还原为英文原文。

### 支持语种（全语种支持）

支持 Polymarket 全部非英语页面（包含未来新增语言路径）：
- 简体中文 (`/zh`)、繁體中文 (`/zh-hant`)
- 日本語 (`/ja`)、한국어 (`/ko`)
- Español (`/es`)、Français (`/fr`)、Deutsch (`/de`)、Italiano (`/it`)、Polski (`/pl`)
- Русский (`/ru`)、Українська (`/uk`)
- Tiếng Việt (`/vi`)、ไทย (`/th`)、Bahasa Indonesia (`/id`)、Tagalog (`/tl`)
- हिन्दी (`/hi`)、বাংলা (`/bn`)、العربية (`/ar`)、Português (`/pt`)、Türkçe (`/tr`) 等

---

### 零成本安装方式（任选其一）

#### 方式一：油猴脚本（推荐，支持 Chrome / Edge / Safari / Firefox，一键安装 + 自动更新）
1. 安装浏览器脚本管理器 [Tampermonkey](https://www.tampermonkey.net/) 或 [Violentmonkey](https://violentmonkey.github.io/)。
2. 点击直装地址一键安装：[**安装 Polymarket English Titles 油猴脚本**](https://raw.githubusercontent.com/tolgerx/polymarket-en-titles/main/userscript/polymarket-en-titles.user.js)（源码位于 [`userscript/polymarket-en-titles.user.js`](userscript/polymarket-en-titles.user.js)）。
3. 刷新 Polymarket 任意非英文页面即生效。

#### 方式二：从 GitHub Releases 下载扩展包加载（Chrome / Brave / Arc / Edge / Vivaldi）
1. 前往 [**Releases 最新版本**](https://github.com/tolgerx/polymarket-en-titles/releases/latest) 下载 `polymarket-en-titles-v2.1.0.zip` 并解压。
2. 打开 `chrome://extensions`（Edge 为 `edge://extensions`），开启右上角 **开发者模式**。
3. 点击 **加载已解压的扩展程序**，选择解压出来的文件夹（包含 `manifest.json`）。

---

### 隐私与安全承诺

- **零钱包/账号权限**：不读取钱包、私钥、Cookie、登录态，也不拦截任何交易签名或下单逻辑。
- **零第三方服务器**：仅以只读 `GET` 请求访问 Polymarket 官方公开行情接口 `https://gamma-api.polymarket.com/events`。
- **代码完全公开可审计**：单文件无混淆、无构建黑盒、无任何外部依赖或遥测埋点。

### 性能与工程设计

- **批量合并请求**：每批最多 20 个盘口合并为 1 次 `?slug=...&limit=N` 请求（视口内优先、并发上限 3、同 slug 请求自动去重）。
- **非拉丁语系纯英文快路径**：在中文、日、韩、俄等界面下，原本已是纯英文的盘口（如 `Bitcoin Up or Down`）直接打 `notranslate` 跳过网络请求。
- **两级精简缓存**：`chrome.storage.local`（油猴版自动回退 `localStorage`）+ 内存 L1 缓存（TTL 6 小时，LRU 上限淘汰，仅存标题/选项/规则精简字段）。
- **确定性子市场映射**：通过 Polymarket DOM 锚点 `data-scroll-anchor="event-detail-accordion-item-<id>-<slug>"` 精确按 `id/slug` 匹配选项名，绝不依赖易乱序的概率排序位置。
- **零轮询 + 自变更屏蔽**：通过 `Navigation API` / `popstate` 监听 SPA 路由切换，自动跳过实时报价跳动，杜绝 `MutationObserver` 死循环。

---

## English

### Why This Exists

Polymarket's machine-translated pages frequently distort or **completely invert** market questions:
- `"Jensen Huang out as NVIDIA CEO again by...?"` is translated as *"reinstated / became CEO again"* in Chinese (`/zh`), Japanese (`/ja`), and Russian (`/ru`).
- `"solved by...?"` is translated as *"solved through..."* instead of *"by [date]"*.
- Esports team names like `"Team Spirit"` get literally translated.

**Polymarket English Titles** restores the **canonical English event title, sub-market outcome names, and rules** from Polymarket's public Gamma API (`gamma-api.polymarket.com`), while keeping localized navigation, order buttons, and UI chrome untouched.

### Supported Locales

Automatically activates on all 16 official non-English Polymarket locales (`/zh`, `/zh-hant`, `/ja`, `/es`, `/fr`, `/de`, `/it`, `/pl`, `/ru`, `/uk`, `/vi`, `/th`, `/id`, `/tl`, `/hi`, `/bn`) plus future locales (`/ko`, `/ar`, `/pt`, `/tr`, etc.), and stays completely idle on English (`/`) and other websites.

### Installation

1. **Userscript (Easiest — Chrome / Edge / Safari / Firefox)**: Install [Tampermonkey](https://www.tampermonkey.net/) or [Violentmonkey](https://violentmonkey.github.io/), then click to install directly: [**Install `polymarket-en-titles.user.js`**](https://raw.githubusercontent.com/tolgerx/polymarket-en-titles/main/userscript/polymarket-en-titles.user.js).
2. **Unpacked Extension (Chrome / Brave / Arc / Edge)**: Download `polymarket-en-titles-v2.1.0.zip` from [**GitHub Releases**](https://github.com/tolgerx/polymarket-en-titles/releases/latest), unzip it, open `chrome://extensions`, enable **Developer mode**, and click **Load unpacked**.

### Privacy & Architecture

- **Zero wallet/account access**, **zero tracking**, **zero third-party servers** — only read-only `GET` requests to `https://gamma-api.polymarket.com/events`.
- **Batched API fetches** (`?slug=...&limit=N`, viewport-prioritized, max 3 concurrent, in-flight deduplication) + 6h L1/L2 cache (`chrome.storage.local` / `localStorage`) + zero-fetch fast path for already-English cards on non-Latin locales.
- **Deterministic outcome matching** via `data-scroll-anchor="event-detail-accordion-item-<id>-<slug>"` (never relies on probability-sorted DOM order).
- **Zero-polling SPA navigation** + self-mutation guard (`withObserverPaused` + `takeRecords()`).

### License

[MIT](LICENSE)
