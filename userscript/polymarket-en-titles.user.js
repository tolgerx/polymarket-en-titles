// ==UserScript==
// @name         Polymarket English Titles
// @name:zh-CN   Polymarket 英文盘口标题还原
// @name:zh-TW   Polymarket 英文盤口標題還原
// @name:ja      Polymarket 英語マーケットタイトル復元
// @name:ko      Polymarket 영문 마켓 제목 복원
// @name:es      Polymarket Títulos en Inglés
// @name:fr      Polymarket Titres en Anglais
// @name:de      Polymarket Englische Markttitel
// @name:ru      Polymarket Английские названия рынков
// @namespace    https://github.com/tolgerx/polymarket-en-titles
// @version      2.1.0
// @description  Restore original English market titles, outcome labels, and rules on any non-English Polymarket UI while keeping localized navigation and trading buttons intact.
// @description:zh-CN 在 Polymarket 所有非英文界面下，保留本地化导航与交易按钮，高速将盘口标题、子市场选项名与规则正文精准还原为英文原文。
// @description:zh-TW 在 Polymarket 所有非英文介面下，保留本地化導覽與交易按鈕，高速將盤口標題、子市場選項名與規則正文精準還原為英文原文。
// @description:ja    Polymarketの日本語など非英語UIで、ナビゲーションや取引UIを保ったままマーケットタイトル・選択肢・ルール原文を英語に戻します。
// @description:ko    Polymarket 비영어 UI에서 로컬 내비게이션과 거래 버튼을 유지한 채 마켓 제목, 옵션 이름, 규칙 원문을 영어로 복원합니다.
// @description:es    Restaura los títulos originales en inglés de mercados, opciones y reglas en Polymarket manteniendo la interfaz y los botones de trading en español.
// @description:fr    Restaure les titres originaux en anglais des marchés, options et règles sur Polymarket tout en conservant l'interface et les boutons de trading en français.
// @description:de    Stellt originale englische Markttitel, Optionen und Regeln auf Polymarket wieder her und behält die deutsche Benutzeroberfläche sowie Trading-Buttons bei.
// @description:ru    Восстанавливает оригинальные английские названия рынков, исходов и правил на Polymarket, сохраняя русскоязычный интерфейс и кнопки торговли.
// @homepageURL  https://github.com/tolgerx/polymarket-en-titles
// @supportURL   https://github.com/tolgerx/polymarket-en-titles/issues
// @updateURL    https://raw.githubusercontent.com/tolgerx/polymarket-en-titles/main/userscript/polymarket-en-titles.user.js
// @downloadURL  https://raw.githubusercontent.com/tolgerx/polymarket-en-titles/main/userscript/polymarket-en-titles.user.js
// @match        https://polymarket.com/*
// @match        https://www.polymarket.com/*
// @run-at       document-end
// @grant        none
// @license      MIT
// ==/UserScript==

// Polymarket English Titles v2.1.0
// 在任意非英文 Polymarket 界面（中文/日本語/한국어/Español/Français/Deutsch/Русский/العربية 等全语种）下，
// 高性能还原盘口标题、子市场选项名与英文规则原文；官方本地化导航与交易 UI 保持不动。
(() => {
  'use strict';

  const GAMMA_API = 'https://gamma-api.polymarket.com/events';
  const STORAGE_KEY = 'pm_en_cache_v2';
  const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
  const MISS_TTL_MS = 10 * 60 * 1000;
  const ERR_BACKOFF_MS = 15 * 1000;
  const MAX_CACHE_ENTRIES = 1500;
  const USERSCRIPT_MAX_CACHE_ENTRIES = 600;
  const BATCH_MAX_SLUGS = 20;
  const BATCH_MAX_QUERY_LEN = 1500;
  const MAX_CONCURRENT_BATCHES = 3;
  const FETCH_TIMEOUT_MS = 8000;
  const FLUSH_DEBOUNCE_MS = 1000;
  const SCAN_DEBOUNCE_MS = 60;

  // 覆盖 Polymarket 现行 16 个非英语语种及常见未来语种（显式排除 en）
  const SUPPORTED_LOCALE_BASES = new Set([
    'bn', 'de', 'es', 'fr', 'hi', 'id', 'it', 'ja', 'pl', 'ru', 'th', 'tl', 'uk', 'vi', 'zh',
    'ar', 'ko', 'pt', 'tr', 'nl', 'sv', 'da', 'fi', 'no', 'cs', 'el', 'he', 'hu', 'ro',
    'ms', 'fa', 'ur', 'bg', 'hr', 'sk', 'sl', 'sr', 'et', 'lv', 'lt', 'ca',
  ]);
  const NON_LATIN_LOCALE_BASES = new Set([
    'zh', 'ja', 'ko', 'ru', 'uk', 'th', 'hi', 'bn', 'ar', 'he', 'el', 'fa', 'ur',
  ]);
  const ENGLISH_CHARS_ONLY_RE = /^[\x00-\x7F\u00A0\u2013\u2014\u2018\u2019\u201C\u201D\u2026]+$/;
  const LOCALE_PREFIX_RE = /^\/([a-z]{2}(?:-[a-z0-9]{2,8})?)(?:\/|$)/i;
  const ANCHOR_RE = /^event-detail-accordion-item-(\d+)-(.+)$/;
  const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'SVG', 'PATH', 'CANVAS', 'LINK', 'META', 'NOSCRIPT']);
  const NON_EVENT_SPORTS_SEGMENTS = new Set([
    'live', 'futures', 'games', 'props', 'all', 'standings',
    'schedule', 'teams', 'players', 'general', 'trending', 'new',
  ]);
  const NUMERIC_OR_PRICE_RE = /^[\s~≈$€£¥¢₹₽₩฿₫₴]*[\d.,]+(?:\s*[KMBkmb%¢$€£¥₹₽₩฿₫₴]+)?(?:\s*[-–—/]\s*[\d.,]+[%¢$€£¥]?)?$/;
  const VOLUME_LINE_RE = /^(?:[$€£¥₹₽₩]\s*[\d.,]+|[\d.,\s]+\s*[$€£¥₹₽₩](?:\s|$))|[\d.,]+\s*(?:[$€£¥₹₽₩]|vol\.?|volume|交易量|成交额|取引高|объем|объём|거래량|volumen)\b/i;
  const RESERVED_UI_TOKENS = new Set([
    'yes', 'no', 'buy', 'sell', 'more', 'less', 'all', 'rules', 'comments', 'holders', 'positions',
    'volume', 'limit', 'market', 'live', 'new', 'show more', 'show less', 'confirm', 'cancel',
    '是', '否', '买', '卖', '买入', '卖出', '全部', '规则', '盘口背景', '评论', '持仓', '交易量',
    '展开', '收起', '更多', '其他', '直播', '限价', '市价', '确定', '取消', '顯示更多', '收起', '規則',
    'はい', 'いいえ', '購入', '売却', 'すべて', 'ルール', '取引高', 'コメント', '保有者', 'ポジション',
    '예', '아니오', '매수', '매도', '전체', '규칙', '거래량', '댓글', '보유자',
    'oui', 'non', 'acheter', 'vendre', 'tout', 'règles', 'commentaires', 'plus', 'moins',
    'sí', 'si', 'comprar', 'vender', 'todo', 'reglas', 'comentarios', 'más', 'menos',
    'ja', 'nein', 'kaufen', 'verkaufen', 'alle', 'regeln', 'kommentare', 'mehr', 'weniger',
    'да', 'нет', 'купить', 'продать', 'все', 'правила', 'комментарии', 'объем', 'объём',
    'tak', 'nie', 'kup', 'sprzedaj', 'wszystko', 'zasady',
    'sì', 'acquista', 'vendi', 'tutto', 'regole',
    'ya', 'tidak', 'beli', 'jual', 'semua', 'aturan',
    'có', 'không', 'mua', 'bán', 'tất cả', 'quy tắc',
    'ใช่', 'ไม่', 'ซื้อ', 'ขาย', 'ทั้งหมด', 'กติกา',
    'نعم', 'لا', 'شراء', 'بيع', 'الكل', 'القواعد',
    'हाँ', 'नहीं', 'হ্যাঁ', 'না', 'oo', 'hindi', 'так', 'ні', 'купити', 'продати',
  ]);
  const TITLE_SUFFIXES = [' 预测与赔率', ' 赔率与预测', ' 予測とオッズ', ' | Polymarket'];

  const l1Cache = new Map(); // slug -> SlimEvent
  const hydratedIndex = new WeakMap(); // SlimEvent -> { byId: Map, bySlug: Map }
  const appliedText = new WeakMap(); // Element -> lastAppliedEnText
  const missCache = new Map(); // slug -> expireAt
  const inflight = new Map(); // slug -> Promise<void>
  const knownLocalTitles = new Map(); // eventSlug -> localTitle
  const eventStates = new Map(); // eventSlug -> { localTitle, optionMap }

  let l2Loaded = false;
  let l2Dirty = false;
  let flushTimer = null;
  let navGeneration = 0;
  let lastHref = location.href;
  let isApplying = false;
  let scheduledTimer = null;
  let scheduledRaf = null;
  let mainObserver = null;
  let titleObserver = null;
  const dirtyRoots = new Set();

  // --- 基础安全与规范化工具 ---

  function safeDecode(s) {
    try {
      return decodeURIComponent(s);
    } catch {
      return s;
    }
  }

  function normalizeText(s) {
    return String(s || '').replace(/\u00A0/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function replaceLiteral(str, search, replacement) {
    if (!search || search === replacement) return str;
    const idx = str.indexOf(search);
    if (idx === -1) return str;
    return str.slice(0, idx) + replacement + str.slice(idx + search.length);
  }

  function escapeRegex(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function replaceNormalizedLiteral(str, search, replacement) {
    if (!str || !search || search === replacement) return str;
    const direct = replaceLiteral(str, search, replacement);
    if (direct !== str) return direct;
    const parts = normalizeText(search).split(' ').filter(Boolean);
    if (!parts.length) return str;
    const pattern = parts.map(escapeRegex).join('[\\s\\u00A0]+');
    const m = str.match(new RegExp(pattern));
    if (!m || m.index === undefined) return str;
    return str.slice(0, m.index) + replacement + str.slice(m.index + m[0].length);
  }

  function isNumericOrPrice(s) {
    const t = normalizeText(s);
    if (!t) return false;
    return NUMERIC_OR_PRICE_RE.test(t);
  }

  function isVolumeLine(s) {
    const t = normalizeText(s);
    if (!t) return false;
    return VOLUME_LINE_RE.test(t);
  }

  function isReservedToken(s) {
    const t = normalizeText(s).toLowerCase();
    return !t || RESERVED_UI_TOKENS.has(t);
  }

  // --- 多语种路由与链接解析 ---

  function getLocaleFromPath(pathname = location.pathname) {
    const m = String(pathname || '').match(LOCALE_PREFIX_RE);
    if (!m) return null;
    const code = m[1].toLowerCase();
    const base = code.split('-')[0];
    return SUPPORTED_LOCALE_BASES.has(base) ? code : null;
  }

  function stripLocalePrefix(pathname) {
    const locale = getLocaleFromPath(pathname);
    if (!locale) return pathname;
    return pathname.slice(locale.length + 1) || '/';
  }

  function isLocalizedUI(pathname = location.pathname) {
    return getLocaleFromPath(pathname) !== null;
  }

  function needsRestoreForLocale(text, locale = getLocaleFromPath()) {
    if (!text) return false;
    if (locale) {
      const base = locale.split('-')[0];
      if (NON_LATIN_LOCALE_BASES.has(base) && ENGLISH_CHARS_ONLY_RE.test(text)) {
        return false;
      }
    }
    return true;
  }

  function getEventState(eventSlug) {
    let st = eventStates.get(eventSlug);
    if (!st) {
      st = {
        localTitle: knownLocalTitles.get(eventSlug) || '',
        optionMap: new Map(),
      };
      eventStates.set(eventSlug, st);
    } else if (!st.localTitle && knownLocalTitles.has(eventSlug)) {
      st.localTitle = knownLocalTitles.get(eventSlug);
    }
    return st;
  }

  function isValidSportsSlug(rawSlug) {
    if (!rawSlug) return false;
    const slug = safeDecode(rawSlug);
    return slug.length >= 6 && slug.includes('-') && !NON_EVENT_SPORTS_SEGMENTS.has(slug.toLowerCase());
  }

  function matchSubpathToEvent(subpath, searchParams) {
    let m = subpath.match(/^\/event\/([^/?#]+)(?:\/([^/?#]+))?$/);
    if (m) {
      const eventSlug = safeDecode(m[1]);
      const pathMarket = m[2] ? safeDecode(m[2]) : null;
      const queryMarket = searchParams ? searchParams.get('marketSlug') : null;
      const marketSlug = pathMarket || (queryMarket ? safeDecode(queryMarket) : null);
      const isOutcomeButton = !!(searchParams && searchParams.has('outcomeIndex'));
      return { eventSlug, marketSlug, isOutcomeButton };
    }
    m = subpath.match(/^\/sports\/([^/?#]+)\/([^/?#]+)$/);
    if (m && isValidSportsSlug(m[2])) {
      return { eventSlug: safeDecode(m[2]), marketSlug: null, isOutcomeButton: false };
    }
    m = subpath.match(/^\/esports\/[^/?#]+\/[^/?#]+\/([^/?#]+)$/);
    if (m && isValidSportsSlug(m[1])) {
      return { eventSlug: safeDecode(m[1]), marketSlug: null, isOutcomeButton: false };
    }
    return null;
  }

  function parseLinkHref(rawHref) {
    if (!rawHref) return null;
    if (rawHref.startsWith('#') || rawHref.startsWith('javascript:') || rawHref.startsWith('mailto:')) {
      return null;
    }
    let url;
    try {
      const base = (location.origin && location.origin !== 'null') ? location.origin : 'https://polymarket.com';
      url = new URL(rawHref, base);
    } catch {
      return null;
    }
    if (url.hostname !== 'polymarket.com' && url.hostname !== 'www.polymarket.com' && url.hostname !== location.hostname) {
      return null;
    }
    if (!isLocalizedUI(url.pathname)) return null;
    const subpath = stripLocalePrefix(url.pathname).replace(/\/+$/, '');
    return matchSubpathToEvent(subpath, url.searchParams);
  }

  function getCurrentPageEventSlug(pathname = location.pathname) {
    if (!isLocalizedUI(pathname)) return null;
    const subpath = stripLocalePrefix(pathname).replace(/\/+$/, '');
    const parsed = matchSubpathToEvent(subpath, null);
    return parsed ? parsed.eventSlug : null;
  }

  // --- 两级精简缓存（chrome.storage.local + localStorage 双支持）+ 批量并发池 ---

  function toSlimEvent(ev, now = Date.now()) {
    const desc = typeof ev.description === 'string' ? ev.description : '';
    const markets = Array.isArray(ev.markets)
      ? ev.markets.map(mk => {
        const mDesc = typeof mk.description === 'string' && mk.description !== desc ? mk.description : '';
        return {
          id: mk.id != null ? String(mk.id) : '',
          s: mk.slug || '',
          g: mk.groupItemTitle || '',
          q: mk.question || '',
          d: mDesc,
        };
      })
      : [];
    return {
      t: ev.title || '',
      d: desc,
      m: markets,
      ts: now,
    };
  }

  function getEventIndex(slim) {
    let idx = hydratedIndex.get(slim);
    if (!idx) {
      const byId = new Map();
      const bySlug = new Map();
      for (const mk of slim.m || []) {
        if (mk.id) byId.set(mk.id, mk);
        if (mk.s) bySlug.set(mk.s, mk);
      }
      idx = { byId, bySlug };
      hydratedIndex.set(slim, idx);
    }
    return idx;
  }

  function getCachedEvent(slug, now = Date.now()) {
    const ev = l1Cache.get(slug);
    if (!ev) return null;
    if (now - ev.ts > CACHE_TTL_MS) {
      l1Cache.delete(slug);
      return null;
    }
    return ev;
  }

  function setCachedEvent(slug, slim) {
    l1Cache.set(slug, slim);
    l2Dirty = true;
    scheduleL2Flush();
  }

  function getStorageLocal() {
    return typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local
      ? chrome.storage.local
      : null;
  }

  function getWebLocalStorage() {
    try {
      return typeof localStorage !== 'undefined' ? localStorage : null;
    } catch {
      return null;
    }
  }

  function ingestCacheObject(data, now = Date.now()) {
    if (!data || typeof data !== 'object') return;
    for (const [slug, slim] of Object.entries(data)) {
      if (!slim || typeof slim.ts !== 'number' || now - slim.ts > CACHE_TTL_MS) continue;
      if (!l1Cache.has(slug)) l1Cache.set(slug, slim);
    }
  }

  async function loadL2Cache() {
    if (l2Loaded) return;
    l2Loaded = true;
    const storage = getStorageLocal();
    if (storage) {
      try {
        const res = await storage.get(STORAGE_KEY);
        ingestCacheObject(res && res[STORAGE_KEY]);
      } catch {
        // 存储读取失败时静默降级
      }
      return;
    }
    const ls = getWebLocalStorage();
    if (ls) {
      try {
        const raw = ls.getItem(STORAGE_KEY);
        if (raw) ingestCacheObject(JSON.parse(raw));
      } catch {
        // 隐私模式或损坏缓存时忽略
      }
    }
  }

  function buildPrunedCachePayload(maxEntries) {
    const now = Date.now();
    const entries = [];
    for (const [slug, slim] of l1Cache.entries()) {
      if (now - slim.ts <= CACHE_TTL_MS) entries.push([slug, slim]);
      else l1Cache.delete(slug);
    }
    if (entries.length > maxEntries) {
      entries.sort((a, b) => a[1].ts - b[1].ts);
      const dropCount = entries.length - maxEntries;
      for (let i = 0; i < dropCount; i++) {
        l1Cache.delete(entries[i][0]);
      }
      entries.splice(0, dropCount);
    }
    const payload = {};
    for (const [slug, slim] of entries) payload[slug] = slim;
    return { payload, entries };
  }

  function flushL2CacheNow() {
    if (flushTimer) {
      clearTimeout(flushTimer);
      flushTimer = null;
    }
    if (!l2Dirty) return;
    l2Dirty = false;
    const storage = getStorageLocal();
    if (storage) {
      const { payload } = buildPrunedCachePayload(MAX_CACHE_ENTRIES);
      try {
        storage.set({ [STORAGE_KEY]: payload }).catch(() => {});
      } catch {
        // 忽略上下文失效错误
      }
      return;
    }
    const ls = getWebLocalStorage();
    if (ls) {
      const { payload, entries } = buildPrunedCachePayload(USERSCRIPT_MAX_CACHE_ENTRIES);
      try {
        ls.setItem(STORAGE_KEY, JSON.stringify(payload));
      } catch {
        // 配额满时砍半重试一次
        try {
          const half = {};
          for (const [slug, slim] of entries.slice(Math.floor(entries.length / 2))) {
            half[slug] = slim;
          }
          ls.setItem(STORAGE_KEY, JSON.stringify(half));
        } catch {
          // 仍失败则仅用内存缓存
        }
      }
    }
  }

  function scheduleL2Flush() {
    if (flushTimer || (!getStorageLocal() && !getWebLocalStorage())) return;
    flushTimer = setTimeout(flushL2CacheNow, FLUSH_DEBOUNCE_MS);
  }

  function buildSlugChunks(slugs) {
    const chunks = [];
    let current = [];
    let queryLen = 0;
    for (const slug of slugs) {
      const partLen = 6 + encodeURIComponent(slug).length;
      const nextLen = queryLen + partLen;
      if (current.length > 0 && (current.length >= BATCH_MAX_SLUGS || nextLen + 9 > BATCH_MAX_QUERY_LEN)) {
        chunks.push(current);
        current = [slug];
        queryLen = partLen;
      } else {
        current.push(slug);
        queryLen = nextLen;
      }
    }
    if (current.length > 0) chunks.push(current);
    return chunks;
  }

  async function fetchChunk(slugs) {
    const query = slugs.map(s => `slug=${encodeURIComponent(s)}`).join('&');
    const url = `${GAMMA_API}?${query}&limit=${slugs.length}`;
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS) : null;
    try {
      const res = await fetch(url, controller ? { signal: controller.signal } : undefined);
      if (!res.ok) throw new Error(`gamma ${res.status}`);
      const arr = await res.json();
      const now = Date.now();
      const returned = new Set();
      if (Array.isArray(arr)) {
        for (const ev of arr) {
          if (!ev || !ev.slug || !ev.title) continue;
          const slim = toSlimEvent(ev, now);
          setCachedEvent(ev.slug, slim);
          missCache.delete(ev.slug);
          returned.add(ev.slug);
        }
      }
      for (const s of slugs) {
        if (!returned.has(s)) {
          missCache.set(s, now + MISS_TTL_MS);
        }
      }
    } catch {
      const retryAt = Date.now() + ERR_BACKOFF_MS;
      for (const s of slugs) {
        if (!l1Cache.has(s)) missCache.set(s, retryAt);
      }
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  function runChunkWithInflight(chunk) {
    const p = fetchChunk(chunk).finally(() => {
      for (const s of chunk) {
        if (inflight.get(s) === p) inflight.delete(s);
      }
    });
    for (const s of chunk) inflight.set(s, p);
    return p;
  }

  async function runPool(chunks, concurrency, onChunkDone) {
    if (!chunks.length) return;
    let idx = 0;
    const workers = Array.from({ length: Math.min(concurrency, chunks.length) }, async () => {
      while (idx < chunks.length) {
        const chunk = chunks[idx++];
        await runChunkWithInflight(chunk);
        if (onChunkDone) onChunkDone(chunk);
      }
    });
    await Promise.all(workers);
  }

  function partitionFetchSlugs(slugs, now) {
    const toFetch = [];
    const waiters = [];
    const seen = new Set();
    for (const slug of slugs) {
      if (!slug || seen.has(slug)) continue;
      seen.add(slug);
      if (getCachedEvent(slug, now)) continue;
      const pending = inflight.get(slug);
      if (pending) {
        waiters.push(pending);
        continue;
      }
      const missUntil = missCache.get(slug);
      if (missUntil && missUntil > now) continue;
      if (missUntil) missCache.delete(slug);
      toFetch.push(slug);
    }
    return { toFetch, waiters };
  }

  async function fetchEventsBatch(prioritySlugs, deferredSlugs = [], onDeferredDone = null) {
    const now = Date.now();
    const prio = partitionFetchSlugs(prioritySlugs, now);
    const prioSet = new Set(prioritySlugs);
    const filteredDeferred = deferredSlugs.filter(s => !prioSet.has(s));
    const def = partitionFetchSlugs(filteredDeferred, now);

    const prioChunks = buildSlugChunks(prio.toFetch);
    await Promise.all([
      ...prio.waiters,
      runPool(prioChunks, MAX_CONCURRENT_BATCHES, null),
    ]);

    const defChunks = buildSlugChunks(def.toFetch);
    if (defChunks.length || def.waiters.length) {
      const defPromise = Promise.all([
        ...def.waiters,
        runPool(defChunks, MAX_CONCURRENT_BATCHES, onDeferredDone),
      ]);
      if (!onDeferredDone) await defPromise;
    }
  }

  // --- 精准 DOM 更新器 ---

  function withObserverPaused(fn) {
    const prev = isApplying;
    isApplying = true;
    try {
      return fn();
    } finally {
      if (mainObserver) mainObserver.takeRecords();
      if (titleObserver) titleObserver.takeRecords();
      isApplying = prev;
    }
  }

  function tagNoTranslate(el) {
    if (!el || el.nodeType !== 1) return;
    if (el.getAttribute('translate') !== 'no') el.setAttribute('translate', 'no');
    if (!el.classList.contains('notranslate')) el.classList.add('notranslate');
  }

  function findFirstNonEmptyTextNode(root) {
    for (const child of root.childNodes) {
      if (child.nodeType === 3 && child.nodeValue.trim()) return child;
    }
    if (root.children.length === 1) {
      return findFirstNonEmptyTextNode(root.children[0]);
    }
    return null;
  }

  function setElementText(el, enText) {
    if (!el || !enText) return false;
    const currentNorm = normalizeText(el.textContent);
    const enNorm = normalizeText(enText);
    if (currentNorm === enNorm) {
      appliedText.set(el, enText);
      tagNoTranslate(el);
      return false;
    }
    if (el.childNodes.length === 1 && el.firstChild.nodeType === 3) {
      const raw = el.firstChild.nodeValue;
      const trimmed = raw.trim();
      el.firstChild.nodeValue = trimmed ? replaceLiteral(raw, trimmed, enText) : enText;
      appliedText.set(el, enText);
      tagNoTranslate(el);
      return true;
    }
    const textNode = findFirstNonEmptyTextNode(el);
    if (textNode) {
      const raw = textNode.nodeValue;
      const trimmed = raw.trim();
      if (normalizeText(trimmed) === currentNorm) {
        textNode.nodeValue = replaceLiteral(raw, trimmed, enText);
        appliedText.set(el, enText);
        tagNoTranslate(el);
        return true;
      }
    }
    el.textContent = enText;
    appliedText.set(el, enText);
    tagNoTranslate(el);
    return true;
  }

  function updateImgAlt(container, localTitle, enTitle) {
    if (!container || !localTitle || !enTitle) return;
    if (normalizeText(localTitle) === normalizeText(enTitle)) return;
    const imgs = container.querySelectorAll('img');
    for (const img of imgs) {
      if (!img.alt) continue;
      const nextAlt = replaceNormalizedLiteral(img.alt, localTitle, enTitle);
      if (nextAlt !== img.alt) img.alt = nextAlt;
    }
  }

  function resolveCardTitleElement(a) {
    const innerH = a.querySelector('h3, h2');
    if (innerH) return { titleEl: innerH, container: a };

    const parentH = a.closest('h3, h2');
    if (parentH) {
      const container = parentH.parentElement && parentH.parentElement.parentElement
        ? parentH.parentElement.parentElement
        : parentH.parentElement;
      return { titleEl: parentH, container };
    }

    const isEmptyOverlay = !a.textContent.trim() || a.getAttribute('aria-hidden') === 'true';
    if (isEmptyOverlay && a.parentElement) {
      const hs = a.parentElement.querySelectorAll('h3, h2');
      if (hs.length === 1) {
        return { titleEl: hs[0], container: a.parentElement };
      }
    }

    if (a.closest('[role="dialog"], [role="listbox"], [role="menu"], header')) {
      const candidate = a.querySelector('p, span') || a;
      const txt = normalizeText(candidate.textContent);
      if (txt && txt.length >= 2 && !isNumericOrPrice(txt) && !isReservedToken(txt)) {
        return { titleEl: candidate, container: a };
      }
    }

    return null;
  }

  function findCardImageContainer(baseContainer, titleEl) {
    let cur = baseContainer;
    for (let i = 0; i < 4 && cur && cur.tagName !== 'MAIN' && cur.tagName !== 'BODY'; i++) {
      if (cur.querySelector('img')) {
        if (cur.querySelectorAll('h3, h2').length <= 1) return cur;
        break;
      }
      cur = cur.parentElement;
    }
    return baseContainer || (titleEl ? titleEl.parentElement : null);
  }

  function isInViewport(el) {
    if (typeof el.getBoundingClientRect !== 'function') return true;
    const rect = el.getBoundingClientRect();
    const vh = typeof innerHeight === 'number' ? innerHeight : 900;
    return rect.bottom >= -300 && rect.top <= vh + 600;
  }

  function collectLinkTargets(roots) {
    const eventTargets = [];
    const marketTargets = [];
    const seenLinks = new Set();

    const rootList = roots && roots.length ? roots : [document.body || document.documentElement];
    for (const root of rootList) {
      if (!root || root.nodeType !== 1) continue;
      const links = root.tagName === 'A' ? [root] : root.querySelectorAll('a[href]');
      for (const a of links) {
        if (seenLinks.has(a)) continue;
        seenLinks.add(a);
        if (a.closest('nav, footer')) continue;

        const parsed = parseLinkHref(a.getAttribute('href') || '');
        if (!parsed || parsed.isOutcomeButton) continue;

        if (parsed.marketSlug) {
          const optEl = a.querySelector('p') || a.querySelector('span.truncate') || a;
          const txt = normalizeText(optEl.textContent);
          if (!txt || isNumericOrPrice(txt) || isReservedToken(txt)) continue;
          if (!needsRestoreForLocale(txt)) {
            tagNoTranslate(optEl);
            continue;
          }
          const cached = getCachedEvent(parsed.eventSlug);
          if (cached) {
            const mk = getEventIndex(cached).bySlug.get(parsed.marketSlug);
            const en = mk && (mk.g || mk.q);
            if (en && txt === normalizeText(en)) {
              tagNoTranslate(optEl);
              continue;
            }
          }
          marketTargets.push({ el: optEl, eventSlug: parsed.eventSlug, marketSlug: parsed.marketSlug });
          continue;
        }

        const resolved = resolveCardTitleElement(a);
        if (!resolved || !resolved.titleEl) continue;
        const txt = normalizeText(resolved.titleEl.textContent);
        if (!txt) continue;
        if (!needsRestoreForLocale(txt)) {
          tagNoTranslate(resolved.titleEl);
          continue;
        }
        const cached = getCachedEvent(parsed.eventSlug);
        if (cached && txt === normalizeText(cached.t)) {
          tagNoTranslate(resolved.titleEl);
          continue;
        }
        eventTargets.push({
          titleEl: resolved.titleEl,
          container: resolved.container,
          eventSlug: parsed.eventSlug,
        });
      }
    }
    return { eventTargets, marketTargets };
  }

  function applyLinkTargets(eventTargets, marketTargets) {
    withObserverPaused(() => {
      for (const item of eventTargets) {
        const ev = getCachedEvent(item.eventSlug);
        if (!ev || !ev.t) continue;
        const localRaw = item.titleEl.textContent.trim();
        if (localRaw && normalizeText(localRaw) !== normalizeText(ev.t)) {
          knownLocalTitles.set(item.eventSlug, localRaw);
          const imgWrap = findCardImageContainer(item.container, item.titleEl);
          updateImgAlt(imgWrap, localRaw, ev.t);
        }
        setElementText(item.titleEl, ev.t);
      }

      for (const item of marketTargets) {
        const ev = getCachedEvent(item.eventSlug);
        if (!ev) continue;
        const mk = getEventIndex(ev).bySlug.get(item.marketSlug);
        const en = mk && (mk.g || mk.q);
        if (!en) continue;
        setElementText(item.el, en);
      }
    });
  }

  async function scanLinksAndCards(roots) {
    const { eventTargets, marketTargets } = collectLinkTargets(roots);
    if (!eventTargets.length && !marketTargets.length) return;

    applyLinkTargets(eventTargets, marketTargets);

    const prioritySlugs = [];
    const deferredSlugs = [];
    for (const item of eventTargets) {
      if (getCachedEvent(item.eventSlug)) continue;
      if (isInViewport(item.titleEl)) prioritySlugs.push(item.eventSlug);
      else deferredSlugs.push(item.eventSlug);
    }
    for (const item of marketTargets) {
      if (getCachedEvent(item.eventSlug)) continue;
      if (isInViewport(item.el)) prioritySlugs.push(item.eventSlug);
      else deferredSlugs.push(item.eventSlug);
    }

    if (!prioritySlugs.length && !deferredSlugs.length) return;
    await fetchEventsBatch(prioritySlugs, deferredSlugs, () => {
      if (isLocalizedUI()) applyLinkTargets(eventTargets, marketTargets);
    });
    if (isLocalizedUI()) applyLinkTargets(eventTargets, marketTargets);
  }

  // --- 详情页标题、确定性子市场选项与语言无关 Rules 还原 ---

  function updateDocumentTitle(ev, state) {
    if (!ev || !ev.t) return;
    const curTitle = document.title;
    if (!curTitle) return;
    const normCur = normalizeText(curTitle);
    const normEn = normalizeText(ev.t);
    if (normCur.includes(normEn)) return;

    const candidates = [state.localTitle, knownLocalTitles.get(ev.slug)];
    for (const local of candidates) {
      if (!local) continue;
      let replaced = replaceNormalizedLiteral(curTitle, local, ev.t);
      if (replaced !== curTitle) {
        // 清理俄语等 <title> 在原本地化标题后额外拼接的截断省略号（如 "...?... 2026 | Polymarket"）
        const tailAfterEn = replaced.slice(ev.t.length);
        const strayEllipsis = tailAfterEn.match(/^(?:\.\.\.|…)+(\s+\d{4}\s*\|\s*Polymarket|\s*\|\s*Polymarket)$/);
        if (strayEllipsis && replaced.startsWith(ev.t)) {
          replaced = ev.t + strayEllipsis[1];
        }
        document.title = replaced;
        return;
      }
      // 处理法语/俄语等在 <title> 中将本地化标题截断为 "... 2026 | Polymarket" 的情况
      const normLoc = normalizeText(local);
      const prefixLen = Math.min(20, normLoc.length);
      if (prefixLen >= 10 && normCur.startsWith(normLoc.slice(0, prefixLen))) {
        const tailMatch = curTitle.match(/(\s+\d{4}\s*\|\s*Polymarket|\s*\|\s*Polymarket)$/);
        if (tailMatch) {
          document.title = ev.t + tailMatch[1];
          return;
        }
      }
    }

    for (const suffix of TITLE_SUFFIXES) {
      const idx = curTitle.indexOf(suffix);
      if (idx > 0) {
        document.title = ev.t + curTitle.slice(idx);
        return;
      }
    }
  }

  function findOptionTitleParagraph(row) {
    const ps = row.querySelectorAll('p');
    for (const p of ps) {
      const t = normalizeText(p.textContent);
      if (!t) continue;
      if (isVolumeLine(t) || isNumericOrPrice(t)) continue;
      return p;
    }
    return null;
  }

  function extractAsciiWords(text) {
    const matches = text.toLowerCase().match(/[a-z0-9]{4,}/g);
    return matches || [];
  }

  function isAlreadyEnglishRule(domText, enRule) {
    const normDom = normalizeText(domText).toLowerCase();
    const normEn = normalizeText(enRule).toLowerCase();
    if (!normEn) return true;
    if (normDom.startsWith(normEn.slice(0, Math.min(25, normEn.length)))) return true;

    const enWords = extractAsciiWords(normEn.slice(0, 260));
    if (!enWords.length) return true;
    const domWordSet = new Set(extractAsciiWords(normDom.slice(0, 320)));
    let hits = 0;
    for (const w of enWords) {
      if (domWordSet.has(w)) hits++;
    }
    const minCount = Math.min(3, enWords.length);
    return hits >= minCount && (hits / enWords.length) >= 0.55;
  }

  function resolveRulesBodyText(ev) {
    if (!ev) return '';
    let activeSlug = null;
    try {
      activeSlug = new URLSearchParams(location.search).get('marketSlug');
    } catch {
      activeSlug = null;
    }
    if (activeSlug) {
      const mk = getEventIndex(ev).bySlug.get(safeDecode(activeSlug));
      if (mk && mk.d) return mk.d;
    }
    if (ev.d) return ev.d;
    const firstMk = ev.m && ev.m[0];
    if (firstMk && firstMk.d) return firstMk.d;
    return '';
  }

  function restoreRuleContainers(root, enRule) {
    if (!root || !enRule) return;
    const candidates = root.querySelectorAll('.whitespace-pre-line span, .whitespace-pre-line, .sr-only, p');
    for (const el of candidates) {
      if (el.querySelector('p, div')) continue;
      // 跳过诸如 "市场开放时间：Nov 23, 2026" 之类的短元信息行
      if (el.tagName === 'P' && el.querySelector('span.font-semibold') && el.textContent.trim().length < 80) {
        continue;
      }
      const t = normalizeText(el.textContent);
      if (!t || t.length < 30) continue;
      if (!isAlreadyEnglishRule(t, enRule)) {
        setElementText(el, enRule);
      } else {
        tagNoTranslate(el);
      }
    }
  }

  function fixRulesPanels(ev) {
    const tablists = document.querySelectorAll('[role="tablist"]');
    for (const tl of tablists) tagNoTranslate(tl);

    const panels = document.querySelectorAll('[role="tabpanel"]');
    const enRuleFallback = resolveRulesBodyText(ev);
    for (const panel of panels) {
      tagNoTranslate(panel);
      const id = panel.id || '';
      const labelledBy = panel.getAttribute('aria-labelledby') || '';
      const isRulesPanel = id.endsWith('-panel-rules') || labelledBy.endsWith('-tab-rules');
      if (isRulesPanel && enRuleFallback) {
        restoreRuleContainers(panel, enRuleFallback);
      }
    }
  }

  function lookupOptionTranslation(optionMap, rawTrimmed) {
    return optionMap.get(rawTrimmed) || optionMap.get(normalizeText(rawTrimmed)) || null;
  }

  function propagateOptionDictionary(optionMap) {
    if (!optionMap || optionMap.size === 0) return;
    const containers = [
      document.querySelector('main'),
      ...document.querySelectorAll('[data-radix-popper-content-wrapper], [role="dialog"]'),
    ];
    for (const container of containers) {
      if (!container) continue;
      const els = container.querySelectorAll('p, span');
      for (const el of els) {
        if (el.closest('[role="tabpanel"], [role="tablist"], nav, footer')) continue;
        for (const child of el.childNodes) {
          if (child.nodeType !== 3) continue;
          const raw = child.nodeValue;
          const trimmed = raw.trim();
          if (!trimmed) continue;
          const en = lookupOptionTranslation(optionMap, trimmed);
          if (en && normalizeText(trimmed) !== normalizeText(en)) {
            child.nodeValue = replaceLiteral(raw, trimmed, en);
            tagNoTranslate(el);
          }
        }
      }
    }
  }

  function applyEventPage(eventSlug, ev) {
    const state = getEventState(eventSlug);
    const { byId, bySlug } = getEventIndex(ev);
    const main = document.querySelector('main');

    withObserverPaused(() => {
      const h1s = main ? main.querySelectorAll('h1') : [];
      for (const h1 of h1s) {
        const cur = h1.textContent.trim();
        if (cur && normalizeText(cur) !== normalizeText(ev.t)) {
          state.localTitle = cur;
          knownLocalTitles.set(eventSlug, cur);
          const imgWrap = h1.closest('div')?.parentElement?.parentElement || h1.parentElement;
          updateImgAlt(imgWrap, cur, ev.t);
        }
        setElementText(h1, ev.t);
      }
      updateDocumentTitle({ ...ev, slug: eventSlug }, state);

      if (main) {
        const rows = main.querySelectorAll('[data-scroll-anchor^="event-detail-accordion-item-"]');
        for (const row of rows) {
          const anchor = row.getAttribute('data-scroll-anchor') || '';
          const m = anchor.match(ANCHOR_RE);
          if (!m) continue;
          const mk = byId.get(m[1]) || bySlug.get(m[2]);
          if (!mk) continue;
          const enOpt = mk.g || mk.q;
          if (enOpt) {
            const p = findOptionTitleParagraph(row);
            if (p) {
              const localRaw = p.textContent.trim();
              const localNorm = normalizeText(localRaw);
              if (localNorm && localNorm !== normalizeText(enOpt)) {
                if (localNorm.length >= 2 && !isReservedToken(localNorm) && !isNumericOrPrice(localNorm)) {
                  state.optionMap.set(localRaw, enOpt);
                  state.optionMap.set(localNorm, enOpt);
                }
                setElementText(p, enOpt);
              } else {
                tagNoTranslate(p);
              }
            }
          }
          const enRowRule = mk.d || ev.d || '';
          if (enRowRule && row.querySelector('[data-state="open"]')) {
            restoreRuleContainers(row, enRowRule);
          }
        }

        propagateOptionDictionary(state.optionMap);
      }

      fixRulesPanels(ev);
    });
  }

  async function fixEventPage(eventSlug, generation) {
    if (!eventSlug) return;
    let ev = getCachedEvent(eventSlug);
    if (!ev) {
      await fetchEventsBatch([eventSlug]);
      if (generation !== navGeneration || !isLocalizedUI()) return;
      ev = getCachedEvent(eventSlug);
    }
    if (!ev) {
      withObserverPaused(() => fixRulesPanels(null));
      return;
    }
    applyEventPage(eventSlug, ev);
  }

  // --- 调度、水合安全与零轮询路由监听 ---

  function flushDirtyWork() {
    scheduledTimer = null;
    scheduledRaf = null;
    if (!isLocalizedUI()) {
      dirtyRoots.clear();
      return;
    }
    const roots = dirtyRoots.size > 0 ? Array.from(dirtyRoots) : null;
    dirtyRoots.clear();

    const gen = navGeneration;
    const pageEventSlug = getCurrentPageEventSlug();
    if (pageEventSlug) {
      fixEventPage(pageEventSlug, gen);
    } else {
      withObserverPaused(() => fixRulesPanels(null));
    }
    scanLinksAndCards(roots);
  }

  function scheduleScan(root = null, immediate = false) {
    if (!isLocalizedUI()) return;
    if (root) {
      if (root === document.body || root === document.documentElement || dirtyRoots.size > 30) {
        dirtyRoots.clear();
        dirtyRoots.add(document.body || document.documentElement);
      } else if (!dirtyRoots.has(document.body) && !dirtyRoots.has(document.documentElement)) {
        dirtyRoots.add(root);
      }
    }
    if (immediate) {
      if (scheduledTimer) { clearTimeout(scheduledTimer); scheduledTimer = null; }
      if (scheduledRaf && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(scheduledRaf);
        scheduledRaf = null;
      }
      flushDirtyWork();
      return;
    }
    if (scheduledTimer || scheduledRaf) return;
    scheduledTimer = setTimeout(() => {
      scheduledTimer = null;
      if (typeof requestAnimationFrame === 'function') {
        scheduledRaf = requestAnimationFrame(flushDirtyWork);
      } else {
        flushDirtyWork();
      }
    }, SCAN_DEBOUNCE_MS);
  }

  function onNavigate() {
    const curHref = location.href;
    if (curHref === lastHref) return;
    lastHref = curHref;
    navGeneration++;
    dirtyRoots.clear();
    if (!isLocalizedUI()) return;
    dirtyRoots.add(document.body || document.documentElement);
    scheduleScan(null, true);
    setTimeout(() => {
      if (isLocalizedUI() && location.href === curHref) {
        scheduleScan(document.body || document.documentElement, true);
      }
    }, 350);
  }

  function nodeNeedsInspection(el) {
    if (!el || el.nodeType !== 1 || SKIP_TAGS.has(el.tagName)) return false;
    if (el.tagName === 'A' || el.tagName === 'H1' || el.tagName === 'H2' || el.tagName === 'H3') return true;
    if (el.hasAttribute('data-scroll-anchor') || el.getAttribute('role') === 'tabpanel') return true;

    const text = el.textContent || '';
    const trimmed = text.trim();
    if (!trimmed) return false;
    if (trimmed.length <= 28 && isNumericOrPrice(trimmed)) return false;
    if (el.querySelector('a[href], h1, [data-scroll-anchor], [role="tabpanel"]')) return true;
    if (el.closest('[data-radix-popper-content-wrapper], [role="dialog"]') && trimmed.length >= 2) return true;

    const pageSlug = getCurrentPageEventSlug();
    if (pageSlug) {
      const st = eventStates.get(pageSlug);
      if (st && st.optionMap.size > 0 && trimmed.length <= 80 && lookupOptionTranslation(st.optionMap, trimmed)) {
        return true;
      }
    }
    return false;
  }

  function startObservers() {
    if (typeof MutationObserver !== 'function') return;
    const target = document.body || document.documentElement;
    if (target && !mainObserver) {
      mainObserver = new MutationObserver(mutations => {
        if (isApplying) return;
        if (location.href !== lastHref) {
          onNavigate();
          return;
        }
        if (!isLocalizedUI()) return;
        let hasDirty = false;
        for (const mut of mutations) {
          if (mut.type !== 'childList') continue;
          for (const node of mut.addedNodes) {
            if (nodeNeedsInspection(node)) {
              dirtyRoots.add(node);
              hasDirty = true;
            }
          }
        }
        if (hasDirty) scheduleScan();
      });
      mainObserver.observe(target, { childList: true, subtree: true });
    }

    const titleEl = document.querySelector('head > title') || document.querySelector('title');
    if (titleEl && !titleObserver) {
      titleObserver = new MutationObserver(() => {
        if (isApplying || !isLocalizedUI()) return;
        const slug = getCurrentPageEventSlug();
        if (!slug) return;
        const ev = getCachedEvent(slug);
        if (ev) {
          withObserverPaused(() => updateDocumentTitle({ ...ev, slug }, getEventState(slug)));
        }
      });
      titleObserver.observe(titleEl, { childList: true, characterData: true, subtree: true });
    }
  }

  function prefetchVisibleSlugs() {
    if (!isLocalizedUI()) return;
    const slugs = [];
    const pageSlug = getCurrentPageEventSlug();
    if (pageSlug) slugs.push(pageSlug);
    const { eventTargets, marketTargets } = collectLinkTargets([document.body || document.documentElement]);
    for (const item of eventTargets) slugs.push(item.eventSlug);
    for (const item of marketTargets) slugs.push(item.eventSlug);
    if (slugs.length) fetchEventsBatch(slugs);
  }

  async function init() {
    if (typeof window !== 'undefined') {
      if (window.navigation && typeof window.navigation.addEventListener === 'function') {
        window.navigation.addEventListener('navigatesuccess', onNavigate);
      }
      window.addEventListener('popstate', onNavigate);
      window.addEventListener('hashchange', onNavigate);
      window.addEventListener('pagehide', flushL2CacheNow);
    }

    startObservers();

    const cacheReady = loadL2Cache();
    prefetchVisibleSlugs();
    await cacheReady;

    if (!isLocalizedUI()) return;

    if (document.readyState === 'complete') {
      scheduleScan(document.body || document.documentElement, true);
    } else {
      let ran = false;
      const runFirstPass = () => {
        if (ran) return;
        ran = true;
        scheduleScan(document.body || document.documentElement, true);
      };
      window.addEventListener('load', runFirstPass, { once: true });
      setTimeout(runFirstPass, 350);
    }

    setTimeout(() => {
      if (isLocalizedUI()) scheduleScan(document.body || document.documentElement, true);
    }, 700);
  }

  if (typeof globalThis !== 'undefined' && globalThis.__PM_EN_ENABLE_TEST_HOOKS__ === true) {
    globalThis.__PM_EN_TEST_HOOKS__ = {
      safeDecode,
      normalizeText,
      replaceLiteral,
      replaceNormalizedLiteral,
      isNumericOrPrice,
      isVolumeLine,
      isReservedToken,
      isAlreadyEnglishRule,
      getLocaleFromPath,
      stripLocalePrefix,
      isLocalizedUI,
      needsRestoreForLocale,
      parseLinkHref,
      getCurrentPageEventSlug,
      toSlimEvent,
      getEventIndex,
      getCachedEvent,
      setCachedEvent,
      loadL2Cache,
      flushL2CacheNow,
      buildSlugChunks,
      fetchEventsBatch,
      setElementText,
      updateImgAlt,
      updateDocumentTitle,
      fixRulesPanels,
      applyEventPage,
      fixEventPage,
      scanLinksAndCards,
      collectLinkTargets,
      applyLinkTargets,
      nodeNeedsInspection,
      startObservers,
      onNavigate,
      l1Cache,
      missCache,
      inflight,
      knownLocalTitles,
      eventStates,
      resetState() {
        l1Cache.clear();
        missCache.clear();
        inflight.clear();
        knownLocalTitles.clear();
        eventStates.clear();
        dirtyRoots.clear();
        l2Loaded = false;
        l2Dirty = false;
        navGeneration = 0;
        lastHref = location.href;
      },
    };
  } else {
    init();
  }
})();
