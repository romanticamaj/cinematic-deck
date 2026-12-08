# 一隻紙做的鳥 · A Paper Bird — 從文字接龍到 AI Agent

一部給一般人看的即時 3D 故事短片，紙紮／紙雕風格，走過台灣的山、海、稻田與竹林。
生態解說員 Gary 和鳥類攝影師 Angela 為了趕出鳥類調查季報，用竹篾和寫滿字的紙紮了一隻台灣藍鵲。牠一開始只會說話；
兩天的旅程裡，牠一課一課長出能力：從文字接龍、context、工具、MCP／connector、權限、Chat／Cowork／Code，
到 Agent、Skill 與排程，最後是一群鳥的 multi-agent。全部畫面都是瀏覽器即時算出來的（three.js + GLSL），不連網。

- ▶ **看電影（自動播放）**：https://romanticamaj.github.io/from-tokens-to-agents/?auto
- 🎤 **上課模式（按一下走一拍）**：https://romanticamaj.github.io/from-tokens-to-agents/
- 🗂 第一版（13 個問題卡版本）：https://romanticamaj.github.io/from-tokens-to-agents/v1.html

建議用有獨立顯卡的電腦、Chrome 或 Edge 全螢幕觀看。

## 十一場

| # | 地點・時間 | 場 | 核心思想 |
|---|---|---|---|
| 1 | 南投・竹山竹林　深夜 | 紙做的鳥 | 它是從大量文字裡學會語言規律的「接字機」 |
| 2 | 台東・池上稻田　清晨 | 下一段字 | 它挑接起來最像話的下一段，不是去查證 |
| 3 | 嘉義・八掌溪　上午 | 一艘紙船 | 它只看得到這一輪送進來的內容，船載得下的有限 |
| 4 | 嘉義・阿里山檜木林　正午 | 給牠一雙手 | 模型只會寫字；工具把字變成動作 |
| 5 | 嘉義・阿里山林鐵　午後 | 接頭 | MCP 是共同規格，connector 是接好的整合 |
| 6 | 花蓮・太魯閣峽谷　黃昏 | 鑰匙 | 權限決定它碰得到什麼；讀到的話不等於授權 |
| 7 | 宜蘭・山腳村落　夜 | 三個工作間 | 同一隻鳥，放進不同工作間，碰得到的範圍不同 |
| 8 | 台南・七股潟湖　第二天清晨 | 交給牠一個目標 | Agent ＝ 目標＋工具＋迴圈＋驗收 |
| 9 | 新北・坪林茶園　上午 | 存成做法 | 做對一次寫成 Skill；記憶在外面；排程按時開始 |
| 10 | 南投・合歡山　午後 | 一群鳥 | 拆得開才分工；要有人把關；鳥越多越花錢 |
| 11 | 新北・平溪　夜 | 天燈 | 換工具之前，先問四件事 |

故事設計與 Codex 審稿紀錄：[`story/STORY.md`](story/STORY.md)、[`story/codex-review.txt`](story/codex-review.txt)。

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

網址加 `#river` 或 `#river-3` 可以直接跳到某一場、某一拍。旁白字幕一直顯示在下方黑邊。

## 文字從哪裡來

- 全片的台詞、字幕、講者備註都在 [`deck/script.js`](deck/script.js)，改字只改這一個檔。
- 畫面上出現的每個數字或事實，都指向 [`deck/facts.js`](deck/facts.js) 的出處（[garyhsieh.com](https://www.garyhsieh.com) 部落格與 AI 概念實驗室）。
- 角色 Gary 與 Angela 的紙紮造型由 Codex 生成（`art-src/cast/`），`python -I tools/keyart.py art-src/cast/*.png` 去背後嵌入。
- 藍鵲是程式生成的參數化模型（`deck/scenes/lib/paper.js` 的 `MAGPIE`）：比例、配色、羽片數、尾羽長度、燈籠腹的亮度都是一個數字，`magpie(W, { tail: { len: 1.8 } })` 就能改。外形以 Codex 畫的設定圖（`art-src/bird2/magpie_sheet.png`）為參考，逐輪「找出五個最大差異 → 修 → 重拍」對齊；`deck-dev-bird/` 是只有鳥的實驗台（含拆層除錯視角）。
- 場景小物件（天燈、十分老街、船、瀑布、車站、蚵寮、茶屋……）同樣用「Codex 參考圖 → 道具實驗台 → 五大差異迴圈」打磨，參數化建在 `deck/scenes/lib/props-*.js`；參考圖與 prompt 在 `art-src/ref/<區域>/`。
- 開場是靜態的「遊戲標題畫面」：Codex 畫的全台紙紮全景（`deck/assets/keyart.webp`，參考 `art-src/ref/title/`）、電影字體標題、讀取中引信；讀完按任意鍵或點擊開始（同時開聲音），`?auto` 會自己開始，`?title` 停在標題畫面（拍海報用）。標題文字在 `deck/deck.json` 的 `card`。
- 每一課結束都有一拍「手機投影片」：主角視角拿起手機（Codex 畫的剪紙雙手，`art-src/pov/` → `tools/pov.py` → `deck/assets/pov_phone.webp`），推進到螢幕滿版看一張傳統投影片（這一課的重點，逐點出現），再拉出、放下手機回到故事。內容在 `deck/script.js` 的 `SLIDES`，畫法在 `deck/scenes/lib/phone.js`（疊在場景最後一格上，不動場景鏡頭與轉場）。
- 投影片下方「參考資料」：OpenAI／Claude／Gemini／Copilot 各一個官方連結（`deck/script.js` 的 `REFS`），圖示是自繪的簡化標誌，投影片滿版時才可點擊、開新分頁。
- 載入：片頭會把十二場全部準備好才出現「點擊開始」（建場景、平行編譯著色器、上傳貼圖、每拍先畫一次），播放時只剩渲染；等待時一隻小藍鵲沿著進度線飛（純 CSS transform，由瀏覽器合成執行緒動畫，不搶預載）。想要一秒就開始、其餘邊播邊準備，網址加 `?fast`。
- 3D 場景緩衝區固定配置成全尺寸，降畫質只縮小繪製範圍（viewport），換等級、轉場降解析度都不重新配置記憶體；相鄰場景的緩衝區在抵達後 0.4 秒才取回，不在轉場當下。
- 效能量測：`python -I tools/perf.py docs/index.html --profile gpu|igpu|cpu4` 自動播完整部片，每一格記 CPU 時間與 GPU 時間（timer query，不受螢幕更新率／遠端桌面影響），輸出各課 p50/p95/p99、超過 16.7 ms 的格數與主執行緒長任務。`?prof` 開啟逐格紀錄、`?prof=parts` 拆場景繪製／後製、`?fixq` 鎖全解析度、`?lv=N` 指定品質等級、`?speed=N` 加速播放、`?msaa=N` 覆寫多重取樣。
- 自適應畫質：依實測每格成本（GPU timer）調整，先降 3D 場景的解析度（字幕、投影片、文字維持清晰），不夠才全部降；轉場（同時畫兩場）時若算起來會超時，暫時再降一點、轉完復原；裝置收斂的等級會記在 localStorage，下次直接從那裡開始。
- 上課跳轉：右上角 ☰（或按 T）從右側滑出目錄，每一課與每一課的投影片都能點擊跳轉；快捷鍵 Shift+←/→ 或 `[` `]` 上一段／下一段、1–9／0 跳到第 N 段、S 跳到本課投影片、H 看全部快捷鍵。手動模式下投影片會停在滿版，按下一步才離開；自動播放才會播完拉出、放下手機。
- 手機：偵測到觸控裝置且直式時，先出現「請把手機橫過來」的旋轉指引（可選擇仍要直式觀看）；第一次輕點會嘗試全螢幕並鎖定橫向（Android 有效，iOS 不支援時安靜略過）。輕點＝下一步、左右滑＝上一步／下一步，長按不會誤觸返回；手機上渲染解析度上限較低、字幕放大一級，並避開瀏海與 Home 條。
- 目錄第一列是「片頭」，可回到片頭卡；聲音開關在右上角、☰ 左邊。
- 片尾（`deck/scenes/finale.js`）：比照片頭的主視覺＋片名，右側十一課一張地圖，最後是 garyhsieh.com（可點擊）。
- 右下角的推進提示是底部黑邊裡的「場記板」：幕數 · 每拍刻度 ·「繼續」細線箭頭；自動播放時箭頭線會像引信一樣填滿倒數。
- `npm run lint` 檢查每一場的節奏和字數規則；`npm test` 跑單元測試。

## 自己建置

需要 Node 20+、Python 3.10+（`pip install fonttools brotli playwright pillow`，再 `playwright install chromium`）。

1. 字型：把 Noto Sans TC、Noto Serif TC、JetBrains Mono 的可變字型放進 `fonts-src/`，執行 `python -I engine/tools/make-fonts.py`（細節見檔頭）。
2. `npm run build` → 產生單一檔案 `docs/index.html`。
3. `npm run verify` → 逐場逐拍截圖、檢查錯誤、網路請求和影格時間，輸出在 `verify-out/`。

## 致謝

引擎改寫自 [3D Showdeck](https://github.com/dr-jun/3d-showdeck)（MIT）。授權細節見 [NOTICE.md](NOTICE.md)。
