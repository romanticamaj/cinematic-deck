const ZH = { 'loading': '載入中', 'Next': '下一步', 'Previous': '上一步', 'Fullscreen': '全螢幕', 'Autoplay': '自動播放', 'Manual': '手動', 'Sound on/off': '聲音開關', 'Sound off': '聲音關閉', 'Sound on': '聲音開啟', 'Speaker notes': '講者備註', 'Overview': '總覽', 'Help': '說明', 'Black screen': '黑屏', 'Notes': '備註', 'Notes window': '備註視窗', 'Next: ': '下一拍：', 'End': '結束', 'Advance to the next step': '前往下一步', 'All scenes': '全部場景', 'Auto': '自動', '→ · Space · click': '→ · 空白鍵 · 點擊', '🔇 Sound off': '🔇 聲音關閉', '🔊 Sound on': '🔊 聲音開啟', '🔊 Turn sound on': '🔊 開啟聲音', 'This presentation needs WebGL 2. Please open it in a recent version of Chrome, Edge, Safari or Firefox.': '這部簡報需要 WebGL 2，請用最新版的 Chrome、Edge、Safari 或 Firefox 開啟。' };
const tr = (en, ko) => { const l = document.documentElement.lang || ''; return l.startsWith('ko') ? ko : l.startsWith('zh') ? (ZH[en] ?? en) : en; };
// Shared boot: fonts, deck, loader, UI.
import { loadFonts } from './engine/text.js';
import { createDeck } from './engine/deck.js';
import { installUI } from './engine/ui.js';

export async function boot({ scenes, transitions, audio }) {
  const errors = [];
  window.__errors = errors;
  addEventListener('error', (e) => errors.push('error: ' + (e.message || e.type)));
  addEventListener('unhandledrejection', (e) => errors.push('rejection: ' + (e.reason && (e.reason.stack || e.reason.message) || e.reason)));
  const ce = console.error.bind(console); console.error = (...a) => { errors.push('console: ' + a.map(String).join(' ').slice(0, 1500)); ce(...a); };
  const qs = new URLSearchParams(location.search), ui = document.getElementById('ui'), canvas = document.getElementById('stage');
  if (qs.has('still')) document.body.classList.add('still');
  const load = document.createElement('div'); load.className = 'load'; if (qs.has('headless')) load.style.display = 'none'; load.innerHTML = `<p>${document.title} · ${tr('loading', '여는 중')}</p><div><i></i></div>`; ui.append(load);
  const bar = load.querySelector('i');
  let deck;
  try {
    await loadFonts();
    deck = await createDeck({ canvas, scenes, transitions, audio, qs });
  } catch (e) {
    console.error(e); load.remove();
    const d = document.createElement('div'); d.className = 'help'; d.textContent = tr('This presentation needs WebGL 2. Please open it in a recent version of Chrome, Edge, Safari or Firefox.', '이 프레젠테이션은 WebGL 2가 필요해요. 최신 Chrome, Edge, Safari 또는 Firefox에서 열어 주세요.'); ui.append(d); return;
  }
  window.__deck = deck;
  deck.errors = errors;
  if (!qs.has('quick') && !qs.has('headless')) await deck.warmAll((p) => { bar.style.width = Math.round(p * 100) + '%'; });
  load.classList.add('gone'); setTimeout(() => load.remove(), 700);
  const m = /^#([a-z0-9]+)(?:-(\d+))?$/.exec(location.hash || '');
  const id = m && scenes.some((s) => s.id === m[1]) ? m[1] : scenes[0].id;
  await deck.start(id, m && m[2] ? +m[2] - 1 : 0);
  if (!qs.has('headless')) installUI(deck, scenes);
  window.ready = true;
  return deck;
}
