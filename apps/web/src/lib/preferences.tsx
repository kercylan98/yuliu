import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { setFormatLocale } from './format.js';
import { DICT, LANGUAGE_OPTIONS, translateText, type LangMode } from './i18n.js';

export type { LangMode };
export { LANGUAGE_OPTIONS };

export type ThemeMode = 'light' | 'dark' | 'system';
export type CurrencyCode = 'CNY' | 'TWD' | 'USD' | 'HKD' | 'EUR' | 'JPY' | 'KRW';

export const CURRENCY_SYMBOL: Record<CurrencyCode, string> = {
  CNY: '¥',
  TWD: 'NT$',
  USD: '$',
  HKD: 'HK$',
  EUR: '€',
  JPY: '¥',
  KRW: '₩',
};

export interface UserPreferences {
  theme: ThemeMode;
  lang: LangMode;
  currency: CurrencyCode;
  dimCents: boolean;
  animateNumbers: boolean;
  inflationEnabled: boolean;
  inflationRatePct: string;
}

const PREFS_KEY = 'yuliu_prefs_v1';

const DEFAULT_PREFS: UserPreferences = {
  theme: 'system',
  lang: 'zh-CN',
  currency: 'CNY',
  dimCents: true,
  animateNumbers: true,
  inflationEnabled: false,
  inflationRatePct: '2.5',
};

function loadPrefs(): UserPreferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    return { ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<UserPreferences>) };
  } catch {
    return DEFAULT_PREFS;
  }
}

// WeakMaps preserving original zh-CN source text & attributes for glitch-free live switching across 5 languages
const origTextMap = new WeakMap<Text, string>();
const translatedTextMap = new WeakMap<Text, string>();
const origAttrMap = new WeakMap<Element, Map<string, string>>();
const translatedAttrMap = new WeakMap<Element, Map<string, string>>();
const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'CODE', 'PRE', 'NOSCRIPT']);
const LOCALIZABLE_ATTRS = ['placeholder', 'title', 'aria-label'] as const;

function shouldSkipTextElement(el: Element | null): boolean {
  let cur: Element | null = el;
  while (cur) {
    if (SKIP_TAGS.has(cur.tagName)) return true;
    if (cur.hasAttribute('data-no-i18n')) return true;
    cur = cur.parentElement;
  }
  return false;
}

function shouldSkipAttrElement(el: Element): boolean {
  let cur: Element | null = el;
  while (cur) {
    if (cur.hasAttribute('data-no-i18n')) return true;
    cur = cur.parentElement;
  }
  return false;
}

function applyCurrency(text: string, currencySymbol: string): string {
  if (!currencySymbol || currencySymbol === '¥' || !text.includes('¥')) return text;
  // Don't touch Currency dropdown option labels like "CNY (¥)" / "JPY (¥)"
  if (/^(CNY|JPY)\s*\(¥\)$/.test(text.trim())) return text;
  return text.replace(/¥(?=\s*[\d,.])/g, currencySymbol);
}

function localizeAttributes(el: Element, lang: LangMode, currencySymbol: string) {
  if (shouldSkipAttrElement(el)) return;
  for (const attr of LOCALIZABLE_ATTRS) {
    const current = el.getAttribute(attr);
    if (!current || !current.trim()) continue;
    let origs = origAttrMap.get(el);
    let lastMap = translatedAttrMap.get(el);
    const lastTranslated = lastMap?.get(attr);
    if (!origs || !origs.has(attr) || (lastTranslated !== undefined && current !== lastTranslated)) {
      if (!origs) {
        origs = new Map();
        origAttrMap.set(el, origs);
      }
      origs.set(attr, current);
    }
    const source = origs.get(attr) ?? current;
    const translated = lang === 'zh-CN' ? source : translateText(source, lang);
    const next = applyCurrency(translated, currencySymbol);
    if (!lastMap) {
      lastMap = new Map();
      translatedAttrMap.set(el, lastMap);
    }
    lastMap.set(attr, next);
    if (next !== current) {
      el.setAttribute(attr, next);
    }
  }
}

function localizeTextNode(node: Text, lang: LangMode, currencySymbol: string) {
  const parent = node.parentElement;
  if (shouldSkipTextElement(parent)) return;
  const current = node.nodeValue ?? '';
  if (!current.trim()) return;

  const lastTranslated = translatedTextMap.get(node);
  if (!origTextMap.has(node) || (lastTranslated !== undefined && current !== lastTranslated)) {
    // Either brand-new node OR React updated the underlying text cleanly
    origTextMap.set(node, current);
  }
  const source = origTextMap.get(node) ?? current;
  const translated = lang === 'zh-CN' ? source : translateText(source, lang);
  const next = applyCurrency(translated, currencySymbol);
  if (next !== current) {
    translatedTextMap.set(node, next);
    node.nodeValue = next;
  } else {
    translatedTextMap.set(node, current);
  }
}

function walkAndLocalize(root: Node, lang: LangMode, currencySymbol: string) {
  if (root.nodeType === Node.TEXT_NODE) {
    localizeTextNode(root as Text, lang, currencySymbol);
    return;
  }
  if (root.nodeType === Node.ELEMENT_NODE) {
    const el = root as Element;
    localizeAttributes(el, lang, currencySymbol);
    if (el.hasAttribute('data-no-i18n')) return;
    // Localize placeholder/title/aria-label on descendant elements
    const attrEls = el.querySelectorAll('[placeholder], [title], [aria-label]');
    for (let i = 0; i < attrEls.length; i++) {
      localizeAttributes(attrEls[i], lang, currencySymbol);
    }
    if (shouldSkipTextElement(el)) return;
  }
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let cur = walker.nextNode();
  while (cur) {
    localizeTextNode(cur as Text, lang, currencySymbol);
    cur = walker.nextNode();
  }
}

interface PreferencesContextValue {
  prefs: UserPreferences;
  resolvedTheme: 'light' | 'dark';
  currencySymbol: string;
  updatePrefs: (patch: Partial<UserPreferences>) => void;
  t: (key: string) => string;
  tr: (zhText: string) => string;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<UserPreferences>(() => loadPrefs());
  const [systemDark, setSystemDark] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false,
  );

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const resolvedTheme: 'light' | 'dark' =
    prefs.theme === 'system' ? (systemDark ? 'dark' : 'light') : prefs.theme;

  // Keep imperative formatters (fmtMoney / fmtCompactMoney / fmtDelta) synchronously aligned before children render
  setFormatLocale(CURRENCY_SYMBOL[prefs.currency] ?? '¥', prefs.lang);

  useEffect(() => {
    const root = document.documentElement;
    if (resolvedTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', resolvedTheme === 'dark' ? '#0B0B0E' : '#F5F4F0');
    }
  }, [resolvedTheme]);

  useEffect(() => {
    document.documentElement.lang = prefs.lang;
    const brandTitle = DICT[prefs.lang]?.brand ?? '预流';
    document.title =
      prefs.lang === 'en-US'
        ? `${brandTitle} · Cashflow Timeline Forecaster`
        : prefs.lang === 'ja-JP'
          ? `${brandTitle} · キャッシュフロー時系列予測`
          : prefs.lang === 'ko-KR'
            ? `${brandTitle} · 현금흐름 시점 예측`
            : prefs.lang === 'zh-TW'
              ? `${brandTitle} · 現金流時點預測`
              : `${brandTitle} · 现金流时点预测`;
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // ignore
    }
  }, [prefs]);

  // Comprehensive DOM Locale & Currency Bridge: microtask-scheduled so modal/tab switches never flash untranslated text
  useEffect(() => {
    const rootEl = document.getElementById('root') ?? document.body;
    if (!rootEl) return;

    const sym = CURRENCY_SYMBOL[prefs.currency] ?? '¥';
    let scheduled = false;
    let disposed = false;
    const pendingNodes = new Set<Node>();
    let isApplying = false;

    const observer = new MutationObserver((mutations) => {
      if (isApplying || disposed) return;
      for (const m of mutations) {
        if (m.type === 'characterData' && m.target) {
          pendingNodes.add(m.target);
        } else if (m.type === 'attributes' && m.target) {
          pendingNodes.add(m.target);
        } else if (m.type === 'childList') {
          m.addedNodes.forEach((n) => pendingNodes.add(n));
        }
      }
      if (pendingNodes.size > 0 && !scheduled) {
        scheduled = true;
        queueMicrotask(flush);
      }
    });

    const flush = () => {
      scheduled = false;
      if (disposed) return;
      isApplying = true;
      try {
        if (pendingNodes.size === 0) {
          walkAndLocalize(rootEl, prefs.lang, sym);
        } else {
          const batch = Array.from(pendingNodes);
          pendingNodes.clear();
          for (const n of batch) {
            if (n.isConnected) walkAndLocalize(n, prefs.lang, sym);
          }
        }
        // Drain mutations caused by our own DOM localization so observer never re-triggers on itself
        observer.takeRecords();
      } finally {
        isApplying = false;
      }
    };

    // Initial synchronous sweep on language or currency switch
    isApplying = true;
    walkAndLocalize(rootEl, prefs.lang, sym);
    observer.takeRecords();
    isApplying = false;

    if (prefs.lang === 'zh-CN' && sym === '¥') return;

    observer.observe(rootEl, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['placeholder', 'title', 'aria-label'],
    });

    return () => {
      disposed = true;
      observer.disconnect();
    };
  }, [prefs.lang, prefs.currency]);

  const value = useMemo<PreferencesContextValue>(
    () => ({
      prefs,
      resolvedTheme,
      currencySymbol: CURRENCY_SYMBOL[prefs.currency] ?? '¥',
      updatePrefs: (patch) => setPrefs((cur) => ({ ...cur, ...patch })),
      t: (key) => DICT[prefs.lang]?.[key] ?? DICT['zh-CN'][key] ?? key,
      tr: (zhText) => translateText(zhText, prefs.lang),
    }),
    [prefs, resolvedTheme],
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences(): PreferencesContextValue {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    return {
      prefs: DEFAULT_PREFS,
      resolvedTheme: 'light',
      currencySymbol: '¥',
      updatePrefs: () => {},
      t: (k) => DICT['zh-CN'][k] ?? k,
      tr: (s) => s,
    };
  }
  return ctx;
}
