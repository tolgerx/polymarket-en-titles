# 宣传文案与配图说明（X / GitHub / Greasy Fork）

## 配图使用说明
- **推荐主力配图（`1280×800` 上下对比图，X 推文 & README 通用）**：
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
>
> #Polymarket #PredictionMarkets
