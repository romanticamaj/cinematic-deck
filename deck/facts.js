// Fact sheet: every number or factual claim that appears on screen points here by id.
// verified: true only after the source was opened and the claim matched its wording.
const LAB = 'https://www.garyhsieh.com/ai-lab';
export const FACTS = {
  'F-01': {
    claim: '100 萬 token 大約是 50 萬個中文字',
    short: '100 萬 token ≈ 50 萬中文字',
    source: 'AI 概念實驗室 · 09 選大腦',
    url: LAB,
    verified: true, // concepts/09-choose-your-brain.md: 「100 萬 token 大概是 50 萬個中文字」
  },
  'F-02': {
    claim: 'Context window 是一次呼叫能傳過去的 token 總量；傳完就沒了，下次要重新傳',
    short: '每一輪都把整段對話重新送一次',
    source: 'garyhsieh.com · 2026-04-07 Context Window',
    url: 'https://www.garyhsieh.com/blog/2026-04-07-ai',
    verified: true, // blog line: 「一次 API call 能傳過去的 token 總量。傳完就沒了，下次要重新傳」
  },
  'F-03': {
    claim: '快滿時會自動 compaction：課堂例子是 99 萬壓成 20 萬，被壓掉的 79 萬就忘了',
    short: '課堂示意：99 萬 → 20 萬，79 萬被丟掉',
    source: 'AI 概念實驗室 · 10 Compaction',
    url: LAB,
    verified: true, // concepts/10-compaction.md
  },
  'F-04': {
    claim: '把交班紀錄寫成檔案，下一段對話讀完就能接著做',
    short: '寫成檔案，下次讀回來',
    source: 'garyhsieh.com · 2026-04-06 Session Handoff',
    url: 'https://www.garyhsieh.com/blog/2026-04-06-session-handoff-long-running',
    verified: true, // 「machine-readable 的交班日誌，下一個 session 讀完就能直接動工」
  },
  'F-05': {
    claim: '訂閱：每月固定金額、有額度上限、用超過等重置；API key：按 token 計費、跑一次扣一次',
    short: '訂閱有上限會重置；API 按用量扣款',
    source: 'AI 概念實驗室 · 33 你有兩個錢包',
    url: LAB,
    verified: true, // concepts/33-subscription-vs-api-key.md
  },
  'F-06': {
    claim: '接法光譜：Connector → CLI → MCP → API key',
    short: 'Connector → CLI → MCP → API key',
    source: 'AI 概念實驗室 · 20 接法光譜',
    url: LAB,
    verified: true, // concepts/20-access-spectrum.md subtitle
  },
};
