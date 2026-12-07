# 宣传文案与配图说明（X / Edge Add-ons）

## 配图使用说明
- **推荐主力配图（`1280×800` 上下对比图，X 推文 & Edge 商店通用）**：
  - `compare_1_jensen_1280x800.png` — 黄仁勋下台 (`out as CEO`) vs 再次出任（红/绿框标注）
  - `compare_2_p_vs_bqp_1280x800.png` — P vs BQP 截止日期 (`solved by...?`) vs “通过……来解决”
- **统一对齐的 4 张单图（`1024×500`，适合 X 四宫格或 README/单独展示）**：
  - `1_jensen_before_1024x500.png` / `2_jensen_after_1024x500.png`
  - `3_p_vs_bqp_before_1024x500.png` / `4_p_vs_bqp_after_1024x500.png`

---

## 1. 中文推特 (X) 文案

> 在 Polymarket 用中文看盘差点被官方机翻坑死：
>
> 1️⃣ 原文 `Jensen Huang out as NVIDIA CEO again by...?`（黄仁勋何时下台）
> → 官方翻成 **“Jensen Huang再次出任NVIDIA首席执行官...？”**（意思完全相反 😅）
>
> 2️⃣ 原文 `Will P vs BQP be solved by...?`（何时解决，选项都是日期）
> → 官方翻成 **“P与BQP是否可以通过……来解决？”**
>
> 平时逛盘习惯中文导航和下单界面，但真金白银看盘还是得看英文原标题才踏实。干脆做了个免费开源插件 **Polymarket English Titles**：
>
> ✅ 保留官方中文 UI，只把盘口标题、子选项、规则精准还原为英文原文
> ✅ 支持 Polymarket 全部非英语语言（简繁中文/日/韩/法/德/西/俄等）
> ✅ 仅调用官方公开只读 API，带本地缓存秒开，不碰钱包、不读 Cookie、零费用
>
> 安装使用（免费）：
> 🔗 GitHub 开源（Chrome/Brave/Edge 本地加载）：`https://github.com/tolgerx/polymarket-en-titles`
> 🔗 油猴脚本一键安装（Chrome/Edge/Safari/Firefox）：`https://raw.githubusercontent.com/tolgerx/polymarket-en-titles/main/userscript/polymarket-en-titles.user.js`
> 🔗 Edge 扩展商店一键安装：`<你的Edge商店链接>`
>
> #Polymarket #预测市场 #Crypto

---

## 2. 英文推特 (X) 文案

> Polymarket’s auto-translation is genuinely risky when real money is on the line.
>
> Two real examples from the Chinese UI:
> • `Jensen Huang out as NVIDIA CEO again by...?`
>   → Translated as **"Jensen Huang becomes NVIDIA CEO again...?"** (literally the exact opposite meaning — same bug happens in 🇯🇵 JA & 🇷🇺 RU too)
> • `Will P vs BQP be solved by...?`
>   → Translated as **"Can P vs BQP be solved through...?"** (breaks the entire date-based question)
>
> Built a free, open-source extension **Polymarket English Titles** so you don't have to switch the whole site to English:
>
> • Keeps your localized UI (menus, portfolio, trading panel)
> • Restores original English market titles, outcome labels & rules via Polymarket’s public Gamma API
> • Works across all non-English Polymarket locales (ZH, JA, KO, FR, DE, ES, RU, AR & more)
> • Batched + cached for instant loading, read-only, zero tracking, zero wallet access
>
> GitHub (Chrome / Brave / Edge): `https://github.com/tolgerx/polymarket-en-titles`
> 1-Click Userscript (Tampermonkey / Violentmonkey): `https://raw.githubusercontent.com/tolgerx/polymarket-en-titles/main/userscript/polymarket-en-titles.user.js`
> Edge Add-ons: `<Edge Add-ons link>`
>
> #Polymarket #PredictionMarkets

---

## 3. Microsoft Edge Add-ons 商店文案

- **扩展名称 (Name)**：
  `Polymarket English Titles`
- **简短描述 (Short description)**：
  `Keep Polymarket’s localized UI while restoring original English market titles, outcome labels, and rules — prevent dangerous auto-translation mistakes.`
- **详细描述 (Description)**：
  ```text
  Polymarket’s built-in machine translation often distorts or reverses critical market meanings (for example, translating "out as CEO by...?" into "becomes CEO again...?"). Switching the whole site to English fixes the titles, but makes daily browsing less convenient if you prefer your native interface.

  Polymarket English Titles solves this cleanly:
  • Keeps the official localized UI (navigation, search bar, portfolio, trading panel) untouched
  • Restores exact original English market titles, sub-market outcome names, and rules using Polymarket’s official public Gamma API
  • Supports all non-English Polymarket locales (简体中文, 繁體中文, 日本語, 한국어, Français, Deutsch, Español, Русский, العربية, and more)
  • Fast & lightweight: batched API requests, local caching, zero polling, and deterministic ID/slug matching to ensure sub-market options never get mixed up

  Privacy & Security:
  • 100% open-source and read-only
  • Only queries public market metadata on gamma-api.polymarket.com
  • Never reads cookies, accounts, wallets, or trading actions

  ---
  在 Polymarket 中文（及日、韩、法、德、西、俄等全部非英语）界面下，保留官方本地化导航与交易 UI，仅将盘口标题、子市场选项名与规则正文高速还原为英文原文，避免官方离谱机翻误导下单。纯开源、只读官方公开接口、不接触钱包与账号数据。
  ```
- **搜索关键词 (Search terms)**：
  `Polymarket`, `English titles`, `translation`, `prediction market`, `英文标题`
