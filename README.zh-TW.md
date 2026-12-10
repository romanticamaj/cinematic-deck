<div align="center">

# Cinematic Deck

**把任何演講、課程或投影片大綱，做成有故事、有電影感的即時 3D「電影簡報」——
一個離線 HTML 檔，上課時一拍一拍講，也能當短片自動播放。**

一個 **Claude Code 與 Codex 都能用**的 skill ＋ 一套可以直接 fork 的引擎。故事設計 → 腳本 → 生成美術 → 即時 three.js 場景 →
手機投影片重點 → 審圖迴圈 → 效能預算 → 發布。

[![Release](https://img.shields.io/github/v/release/romanticamaj/cinematic-deck?color=2a47cf)](https://github.com/romanticamaj/cinematic-deck/releases)
[![Claude Code plugin](https://img.shields.io/badge/Claude%20Code-plugin-d97757)](#安裝-skill)
[![Codex plugin](https://img.shields.io/badge/Codex-plugin-10a37f)](#安裝-skill)
[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
[![Made with three.js](https://img.shields.io/badge/made%20with-three.js-black)](https://threejs.org)

[English](README.md) · **繁體中文**

[**看範例短片**](https://romanticamaj.github.io/cinematic-deck/?auto) ·
[**上課模式**](https://romanticamaj.github.io/cinematic-deck/) ·
[**離線 HTML**](https://github.com/romanticamaj/cinematic-deck/releases/latest)

<p>
<a href="https://romanticamaj.github.io/cinematic-deck/?auto"><img src="docs/media/title.jpg" width="32%" alt="片頭"></a>
<a href="https://romanticamaj.github.io/cinematic-deck/"><img src="docs/media/outline.jpg" width="32%" alt="大綱選單與劇情場景"></a>
<a href="https://romanticamaj.github.io/cinematic-deck/"><img src="docs/media/phone-slide.jpg" width="32%" alt="手機投影片回顧"></a>
</p>

https://github.com/user-attachments/assets/2961530e-6432-47b1-8b78-4c6025213dfe

<sub>50 秒示範影片（有聲音）：實際點過範例簡報，劇情場景、手機投影片回顧、大綱選單，到片尾。用手機看、或這裡播不出來，<a href="https://romanticamaj.github.io/cinematic-deck/media/demo.mp4"><b>▶ 到 GitHub Pages 播放</b></a>。</sub>

</div>

---

## 為什麼

投影片是用說的，電影是用演的。Cinematic Deck 保留了講者需要的一切——一次一個重點、重點投影片、講者備註、
跳到任一段——再包進一部短片裡：一位主角、一個每一場長出一種能力的夥伴、真實的地點、會移動的鏡頭。
成品是**單一 HTML 檔**（不用伺服器、不用網路），任何新版瀏覽器都能播，並依現場電腦自動調整畫質。

這個 repo 包含：

- **Skill**（`plugins/cinematic-deck/`）——完整製作流程，讓你的 coding agent（Claude Code 或 Codex）幫你用*你的*主題做一部。
- **引擎與工具**（`engine/`、`tools/`）——渲染器、轉場、程式化音樂、上課介面、載入畫面、建置、檢查、審圖、效能量測。
- **範例短片**（`deck/`）——《一隻台灣藍鵲：從文字接龍，到會做事的 AI 代理人》，用這套流程做的十一課 AI 課程。
  先 fork，再換成你的內容。（[製作筆記](deck/README.md)）

## 安裝 skill

兩種 agent 共用同一份 skill（Claude Code 讀 `.claude-plugin/`，Codex 讀 `.agents/plugins/` 與 `.codex-plugin/`）。

**Claude Code：**

```text
/plugin install cinematic-deck --marketplace romanticamaj/cinematic-deck
```

或分兩步：

```text
/plugin marketplace add romanticamaj/cinematic-deck
/plugin install cinematic-deck@cinematic-deck
```

**Codex**（需要有 `codex plugin` 指令的 Codex CLI；以 0.169 測試過）：

```bash
codex plugin marketplace add romanticamaj/cinematic-deck
codex plugin add cinematic-deck@cinematic-deck
```

參考圖用 Codex 的圖片生成：在 Codex 裡由 agent 直接畫；在 Claude Code 裡，skill 會詢問要不要安裝 Codex CLI，每一批生成前都會先問你。

然後直接說：

> 把我的工作坊大綱（`talk.md`）做成電影簡報——8 場，一個好奇的實習生和一隻每場學會一招的紙機器人，要在投影機上播。

skill 會從這個範本開專案，先跟你一起寫故事，再一步步走完下面每個階段。

## 製作流程

```mermaid
flowchart LR
  A[你的大綱] --> B[故事<br/>STORY.md]
  B --> C[腳本<br/>script.js · 出處 · 投影片]
  C --> D[美術<br/>生成角色 · 主視覺]
  D --> E[場景<br/>一個概念一個檔]
  E --> F{審圖迴圈<br/>拍 · 比 · 修}
  F -->|下一場| E
  F --> G[教學層<br/>手機投影片 · 目錄]
  G --> H[效能<br/>perf.py 預算]
  H --> I[發布<br/>Pages · tag · release]
```

| 階段 | 產出 | 說明 |
|---|---|---|
| 0 準備 | 範本能建置、能播 | [setup](plugins/cinematic-deck/skills/cinematic-deck/references/setup.md) |
| 1 故事 | 前提、角色、一場一個概念、主戲拍 | [story](plugins/cinematic-deck/skills/cinematic-deck/references/story.md) |
| 2 腳本 | 畫面上每個字（lint 檢查）；有出處的數字 | [script-format](plugins/cinematic-deck/skills/cinematic-deck/references/script-format.md) |
| 3 美術 | 角色、主視覺、道具參考圖（綠幕 → WebP） | [art-pipeline](plugins/cinematic-deck/skills/cinematic-deck/references/art-pipeline.md) |
| 4 場景 | three.js 立體紙景、每拍一個鏡頭、共用字幕層 | [scene-cookbook](plugins/cinematic-deck/skills/cinematic-deck/references/scene-cookbook.md) |
| 5 審圖 | 截圖、縮圖表、「找出五個最大差異」迴圈 | [quality-loop](plugins/cinematic-deck/skills/cinematic-deck/references/quality-loop.md) |
| 6 教學層 | 手機投影片、參考資料、目錄、片尾 | [scene-cookbook](plugins/cinematic-deck/skills/cinematic-deck/references/scene-cookbook.md#teaching-layer) |
| 7 效能 | 強弱兩種 GPU 上整部片的 CPU／GPU 量測 | [performance](plugins/cinematic-deck/skills/cinematic-deck/references/performance.md) |
| 8 發布 | GitHub Pages、版本 tag、附離線 HTML 的 release | [ship](plugins/cinematic-deck/skills/cinematic-deck/references/ship.md) |

## 每一部都有

<table>
<tr>
<td width="50%"><img src="docs/media/phone-in-hand.jpg" alt="主角視角拿起手機"><br><b>手機投影片。</b>每場結尾切到主角視角：拿起手機、推進到一張傳統投影片看重點（原生解析度繪製），再回到故事。</td>
<td width="50%"><img src="docs/media/phone-slide.jpg" alt="滿版投影片與參考資料"><br><b>有出處、可點擊的參考資料。</b>每張投影片下方各家一個官方連結；畫面上每個數字都對到查證過的來源。</td>
</tr>
<tr>
<td><img src="docs/media/outline.jpg" alt="目錄抽屜"><br><b>為上課而做。</b>右上角 ☰ 目錄能跳到片頭、每一場、每一張投影片；投影片會停住等你講完（自動播放時按 K 也能停在投影片）；段落快捷鍵、講者備註，也能自動播放成短片。</td>
<td><img src="docs/media/finale.jpg" alt="片尾地圖"><br><b>片頭與片尾。</b>遊戲感的片頭卡加上沿進度線飛的小鳥；片尾把每一課排成一張地圖，最後是你的網址。</td>
</tr>
</table>

- **一個離線檔**——字型只保留用到的字、素材全部內嵌，約 4–5 MB。
- **到哪都順**——片頭時全部預載（著色器平行編譯）；依*實測* GPU 成本調整畫質，只降 3D 層、文字維持清晰；畫布和螢幕像素 1:1。
- **手機**——直式時提示橫放、輕點／滑動、避開瀏海。
- **品質工具**——`npm run lint`（故事規則）、`npm run verify`（每一拍、錯誤、網路請求）、`tools/perf.py`（整部片的畫格預算）、`shot.py`／`sheet.py`（審圖）。

## 範例：《一隻台灣藍鵲》

生態解說員 Gary 和鳥類攝影師 Angela 為了趕出鳥類調查季報，用竹篾和寫滿字的紙紮了一隻台灣藍鵲。
兩天走過台灣的山海，牠一課一課長出能力：文字接龍、上下文、工具、MCP、權限、三個工作間、目標、做法、一群鳥。

<table>
<tr>
<td><img src="docs/media/scene-workshop.jpg" alt="第 1 場"></td>
<td><img src="docs/media/scene-lagoon.jpg" alt="第 8 場"></td>
</tr>
<tr>
<td><img src="docs/media/scene-ridge.jpg" alt="第 10 場"></td>
<td><img src="docs/media/scene-lanterns.jpg" alt="第 11 場"></td>
</tr>
</table>

| # | 地點・時間 | 場 | 核心概念 |
|---|---|---|---|
| 1 | 南投・竹山竹林　深夜 | 紙做的鳥 | 大型語言模型（LLM）：一台「接字機」 |
| 2 | 台東・池上稻田　清晨 | 下一段字 | 說得順，不等於說得對 |
| 3 | 嘉義・八掌溪　上午 | 一艘紙船 | 上下文（Context）：載量有限 |
| 4 | 嘉義・阿里山檜木林　正午 | 給牠一雙手 | 工具（Tool）：把字變成動作 |
| 5 | 嘉義・阿里山林鐵　午後 | 接頭 | MCP 與 Connector |
| 6 | 花蓮・太魯閣峽谷　黃昏 | 鑰匙 | 權限，才是真正的門 |
| 7 | 宜蘭・山腳村落　夜 | 三個工作間 | Chat、Cowork、Code |
| 8 | 台南・七股潟湖　清晨 | 交給牠一個目標 | 代理（Agent）＝目標＋工具＋迴圈＋驗收 |
| 9 | 新北・坪林茶園　上午 | 存成做法 | Skill、記憶、排程 |
| 10 | 南投・合歡山　午後 | 一群鳥 | 多代理（Multi-agent） |
| 11 | 新北・平溪　夜 | 天燈 | 換工具前，先問四件事 |

`tools/perf.py` 整部片量測：RTX 5070 Ti p95 8.6 ms、最慢一格 22.7 ms；2 核心內顯（最差情境）p95 16.2 ms、超時 4%。

## 上課操作

| 鍵 | 作用 |
|---|---|
| → ／空白鍵／點一下 · ← | 下一拍／上一拍 |
| Shift + ← → · `[` `]` | 上一場／下一場 |
| 1–9、0 · S · T ／ ☰ | 跳到第 N 場 · 本場投影片 · 目錄 |
| K | 暫停／繼續——停在目前的投影片，自動播放時也一樣 |
| A · M · N ／ P · F · H | 自動播放 · 聲音 · 備註／備註視窗 · 全螢幕 · 說明 |

網址：`?auto` 短片模式 · `?fast` 不等預載完就開始 · `#river-3` 直接跳到某場某拍 · `?prof` 逐格效能紀錄。

## 不用 agent 也能用

```bash
npx degit romanticamaj/cinematic-deck my-talk && cd my-talk
# 字型放進 fonts-src/ 後：python -I engine/tools/make-fonts.py
npm run new-scene -- harbor "港口"           # 產生一個入門場景＋它的投影片，已接好
npm run lint && npm run build                # 打開 docs/index.html#harbor-3（或按 S）看投影片
npm test && npm run verify && npm run e2e && npm run audio && npm run perf   # 單元 · 頁面 · 上課操作 · 音量 · 效能預算
npm run art -- prop station "a mountain railway station" --area alishan --run   # 用 Codex 生參考圖
```

需要 Node 20+、Python 3.10+（`pip install fonttools brotli playwright pillow numpy`，`python -m playwright install chromium`），
再照上面各階段的說明做。

<details>
<summary>Repo 結構</summary>

```text
.claude-plugin/marketplace.json     marketplace 設定（這個 repo 可以直接安裝）
plugins/cinematic-deck/             skill：SKILL.md + references/
engine/                             渲染器、轉場、音樂、上課介面、載入畫面（改寫自 3D Showdeck）
tools/                              build · lint · verify · perf · keyart · pov · sheet
deck/                               範例短片：script.js、facts.js、scenes/、assets/
story/                              範例的故事設計與模型審稿
art-src/                            美術 prompt 與生成原檔
docs/                               建置好的短片（GitHub Pages）與 README 圖片
```
</details>

## 致謝

引擎改寫自 [3D Showdeck](https://github.com/dr-jun/3d-showdeck)（MIT）· [three.js](https://threejs.org)（MIT）·
Noto Sans／Serif TC、JetBrains Mono（OFL）。詳見 [NOTICE.md](NOTICE.md)。

由 [Gary Hsieh](https://garyhsieh.com) 製作 · [MIT](LICENSE)
