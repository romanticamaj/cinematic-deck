# 從接龍到代理 · From Tokens to Agents

一部給一般人看的即時 3D 短片：從「文字接龍」一路講到會自己做事的 AI Agent。
13 場、每場從一個課堂上學員真的問過的問題開始；全部畫面都是瀏覽器即時算出來的（three.js + GLSL），沒有影片檔、沒有圖片、不連網。

- ▶ **看電影（自動播放＋字幕）**：https://romanticamaj.github.io/from-tokens-to-agents/?auto
- 🎤 **上課模式（按一下走一拍）**：https://romanticamaj.github.io/from-tokens-to-agents/

建議用有獨立顯卡的電腦、Chrome 或 Edge 全螢幕觀看。

## 片單

| # | 場 | 開場問題 |
|---|---|---|
| 1 | 冷開場：一張普通的投影片 | Agent 到底是什麼？跟聊天差在哪？ |
| 2 | 文字接龍 | 比對報表為什麼漏抓、多抓？能全信嗎？ |
| 3 | 它沒有記憶 | 為什麼新開對話，它表現就不一樣？ |
| 4 | 貨車：context window | 為什麼我用量比別人多、回覆比別人慢？ |
| 5 | 選大腦與成本 | 模型和思考強度要怎麼選？ |
| 6 | 長出手腳：工具 | 為什麼它只抓到摘要，讀不到全文？ |
| 7 | 同一顆大腦，不同身體 | 電腦關掉，AI 還會繼續做事嗎？ |
| 8 | 四把鑰匙：權限 | Connector、MCP、API Key、CLI 差在哪？ |
| 9 | 規定不是牆 | 讓 AI 讀我的資料，會不會外流？ |
| 10 | Skill：把做對的事存成 SOP | Skill 是什麼？跟 Plugin 差在哪？ |
| 11 | MCP 與 connector：接頭 | 這個 connector 為什麼接不上？ |
| 12 | 記憶與排程 | 我的知識庫，到底要放哪裡？ |
| 13 | 收束：四個問題 | 這麼多工具，我該先從哪件事開始？ |

## 操作

| 鍵 | 作用 |
|---|---|
| → / 空白鍵 / 點一下 | 下一拍 |
| ← | 上一拍 |
| A | 自動播放開／關（自動播放時顯示字幕） |
| M | 靜音 |
| N / P | 講者備註 ／ 另開備註視窗 |
| O | 全部場景總覽 |
| B 或 . | 黑屏 |
| F | 全螢幕 |
| ? | 說明 |

網址加 `#truck` 或 `#truck-3` 可以直接跳到某一場、某一拍；加 `?cc` 在上課模式也顯示字幕。

## 文字從哪裡來

- 全片的台詞、字幕、講者備註都在 [`deck/script.js`](deck/script.js)，改字只改這一個檔。
- 畫面上出現的每個數字或事實，都指向 [`deck/facts.js`](deck/facts.js) 的出處（[garyhsieh.com](https://www.garyhsieh.com) 部落格與 AI 概念實驗室）。
- 開場問題整理自實際上課時學員的提問，已改寫成通用說法，見 [`deck/questions.js`](deck/questions.js)。
- `npm run lint` 檢查每一場的節奏和字數規則；`npm test` 跑單元測試。

## 自己建置

需要 Node 20+、Python 3.10+（`pip install fonttools brotli playwright pillow`，再 `playwright install chromium`）。

1. 字型：把 Noto Sans TC、Noto Serif TC、JetBrains Mono 的可變字型放進 `fonts-src/`，執行 `python -I engine/tools/make-fonts.py`（細節見檔頭）。
2. `npm run build` → 產生單一檔案 `docs/index.html`。
3. `npm run verify` → 逐場逐拍截圖、檢查錯誤、網路請求和影格時間，輸出在 `verify-out/`。

## 致謝

引擎改寫自 [3D Showdeck](https://github.com/dr-jun/3d-showdeck)（MIT）。授權細節見 [NOTICE.md](NOTICE.md)。
