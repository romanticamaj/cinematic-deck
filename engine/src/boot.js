const ZH = { 'loading': '讀取中', 'Click to begin': '點擊開始', 'Next': '下一步', 'Previous': '上一步', 'Fullscreen': '全螢幕', 'Autoplay': '自動播放', 'Manual': '手動', 'Sound on/off': '聲音開關', 'Sound off': '聲音關閉', 'Sound on': '聲音開啟', 'Speaker notes': '講者備註', 'Overview': '總覽', 'Help': '說明', 'Black screen': '黑屏', 'Notes': '備註', 'Notes window': '備註視窗', 'Next: ': '下一拍：', 'End': '結束', 'Advance to the next step': '前往下一步', 'All scenes': '全部場景', 'Auto': '自動', '→ · Space · click': '→ · 空白鍵 · 點擊', '🔇 Sound off': '🔇 聲音關閉', '🔊 Sound on': '🔊 聲音開啟', '🔊 Turn sound on': '🔊 開啟聲音', 'This presentation needs WebGL 2. Please open it in a recent version of Chrome, Edge, Safari or Firefox.': '這部簡報需要 WebGL 2，請用最新版的 Chrome、Edge、Safari 或 Firefox 開啟。' };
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
  // Title card: a static key-art "game title screen" (deck/assets/keyart.*), cinematic type, and a hairline 讀取中 fuse.
  const card = (window.__DECK && window.__DECK.card) || {};
  const load = document.createElement('div'); load.className = 'load'; if (qs.has('headless')) load.style.display = 'none';
  const art = window.__ASSETS && window.__ASSETS.keyart;
  const h1 = [...(card.title || document.title)].map((c, i) => `<span style="--i:${i}">${c}</span>`).join('');
  load.innerHTML = `<div class="art"${art ? ` style="background-image:url(${art})"` : ''}></div><div class="veil"></div>
<div class="lb top"></div><div class="lb bot"></div>
<div class="ttl t">${card.kicker ? `<p class="kick">${card.kicker}</p>` : ''}<h1>${h1}</h1>${card.sub ? `<p class="sub">${card.sub}</p>` : ''}</div>
<div class="credit t">${card.credit || ''}</div>
<div class="st t"><span class="lbl">${tr('loading', '여는 중')}</span><span class="pct">0</span><span class="trk"><i></i><b></b></span></div>`;
  ui.append(load);
  const bar = load.querySelector('.trk i'), pct = load.querySelector('.pct'), lbl = load.querySelector('.lbl');
  const fit = () => document.documentElement.style.setProperty('--s', Math.min(innerWidth / 1920, innerHeight / 1080).toFixed(4)); fit(); addEventListener('resize', fit);
  let deck;
  try {
    await loadFonts(); load.classList.add('f');
    deck = await createDeck({ canvas, scenes, transitions, audio, qs });
  } catch (e) {
    console.error(e); load.remove();
    const d = document.createElement('div'); d.className = 'help'; d.textContent = tr('This presentation needs WebGL 2. Please open it in a recent version of Chrome, Edge, Safari or Firefox.', '이 프레젠테이션은 WebGL 2가 필요해요. 최신 Chrome, Edge, Safari 또는 Firefox에서 열어 주세요.'); ui.append(d); return;
  }
  window.__deck = deck;
  deck.errors = errors;
  if (!qs.has('quick') && !qs.has('headless')) await deck.warmAll((p) => { bar.style.transform = `scaleX(${p.toFixed(3)})`; bar.parentNode.style.setProperty('--p', p.toFixed(3)); pct.textContent = Math.round(p * 100); });
  // ready: wait for a click / key (this also unlocks audio). Autoplay and automation start by themselves.
  if (!qs.has('headless')) {
    lbl.textContent = tr('Click to begin', '클릭하여 시작'); load.classList.add('ready');
    await new Promise((res) => {
      let done = false; const go = () => { if (done) return; done = true; removeEventListener('keydown', go); try { deck.audio.unlock(); } catch { /* no audio */ } res(); };
      load.addEventListener('pointerdown', (e) => { e.stopPropagation(); go(); }); addEventListener('keydown', go);
      if (qs.has('title')) { /* hold on the title card (stills, posters) */ } else if (navigator.webdriver || qs.has('quick')) go(); else if (qs.has('auto')) setTimeout(go, 2600);
    });
  }
  load.classList.add('gone'); setTimeout(() => load.remove(), 1400);
  const m = /^#([a-z0-9]+)(?:-(\d+))?$/.exec(location.hash || '');
  const id = m && scenes.some((s) => s.id === m[1]) ? m[1] : scenes[0].id;
  await deck.start(id, m && m[2] ? +m[2] - 1 : 0);
  if (!qs.has('headless')) installUI(deck, scenes);
  window.ready = true;
  return deck;
}
