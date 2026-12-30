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
  plainLanguage: boolean;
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
  plainLanguage: false,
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

const PLAIN_LANGUAGE_RULES: Record<LangMode, Array<[RegExp, string]>> = {
  'zh-CN': [
    [/真实年化\s*IRR/g, '真实年利息'],
    [/年化利率\s*APR/g, '实际年利息'],
    [/年化利率/g, '实际年利息'],
    [/等额本息/g, '每月还一样多'],
    [/等额本金/g, '越还越少'],
    [/先息后本/g, '先只还利息'],
    [/蒙特卡洛/g, '随机波动试算'],
    [/斩杀线/g, '生存底线'],
    [/通胀折现/g, '按物价上涨折算'],
    [/逐期现金流恒等式校验/g, '账目逐月核对'],
    [/恒等式校验/g, '账目核对'],
    [/恒等式/g, '账目核对'],
    [/流动性池/g, '应急备用池'],
    [/总净资产/g, '手头总家底'],
    [/净资产/g, '总家底'],
    [/现金流/g, '手头钱进出'],
    [/复利/g, '利滚利'],
    [/敏感性/g, '影响程度'],
  ],
  'zh-TW': [
    [/真實年化\s*IRR/g, '真實年利息'],
    [/年化利率\s*APR/g, '實際年利息'],
    [/年化利率/g, '實際年利息'],
    [/等額本息/g, '每月還一樣多'],
    [/等額本金/g, '越還越少'],
    [/先息後本/g, '先只還利息'],
    [/蒙地卡羅|蒙特卡洛/g, '隨機波動試算'],
    [/斬殺線/g, '生存底線'],
    [/通膨折現|通脹折現/g, '按物價上漲折算'],
    [/流動性池/g, '應急備用池'],
    [/總淨資產/g, '手頭總家底'],
    [/淨資產/g, '總家底'],
    [/現金流/g, '手頭錢進出'],
    [/複利/g, '利滾利'],
  ],
  'en-US': [
    [/True Annualized IRR|Effective IRR/gi, 'True Yearly Interest'],
    [/Effective APR|\bAPR\b/gi, 'Yearly Rate'],
    [/Monte Carlo/gi, 'Random Stress Sim'],
    [/Kill Line/gi, 'Survival Floor'],
    [/Inflation Discounting/gi, 'Price-Rise Adjusted'],
    [/Total Net Worth/gi, 'Total Wealth'],
    [/Net Worth/gi, 'Total Wealth'],
    [/Liquidity Pool/gi, 'Emergency Stash'],
    [/Identity Check/gi, 'Math Check'],
  ],
  'ja-JP': [
    [/実質年率\s*IRR|実質年率\s*APR|年率\s*APR/g, '本当の年利'],
    [/モンテカルロ/g, 'ランダム変動試算'],
    [/キルライン/g, '生活防衛ライン'],
    [/インフレ割引/g, '物価上昇換算'],
    [/総純資産/g, '手元の総資産'],
    [/純資産/g, '総資産'],
  ],
  'ko-KR': [
    [/실질 연이율\s*IRR|연이율\s*APR/g, '실제 연이자'],
    [/몬테카를로/g, '랜덤 변동 시뮬레이션'],
    [/킬라인/g, '생존 마지노선'],
    [/인플레이션 할인/g, '물가 상승 반영'],
    [/총 순자산/g, '총 재산'],
    [/순자산/g, '총 재산'],
  ],
};

function applyPlainLanguage(text: string, lang: LangMode, enabled: boolean): string {
  if (!enabled) return text;
  const rules = PLAIN_LANGUAGE_RULES[lang] ?? PLAIN_LANGUAGE_RULES['zh-CN'];
  let out = text;
  for (const [pattern, replacement] of rules) {
    out = out.replace(pattern, replacement);
  }
  return out;
}

function applyCurrency(text: string, currencySymbol: string): string {
  if (!currencySymbol || currencySymbol === '¥' || !text.includes('¥')) return text;
  // Don't touch Currency dropdown option labels like "CNY (¥)" / "JPY (¥)"
  if (/^(CNY|JPY)\s*\(¥\)$/.test(text.trim())) return text;
  return text.replace(/¥(?=\s*[\d,.])/g, currencySymbol);
}

function localizeAttributes(
  el: Element,
  lang: LangMode,
  currencySymbol: string,
  plainLanguage: boolean,
) {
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
    const plain = applyPlainLanguage(translated, lang, plainLanguage);
    const next = applyCurrency(plain, currencySymbol);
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

function localizeTextNode(
  node: Text,
  lang: LangMode,
  currencySymbol: string,
  plainLanguage: boolean,
) {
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
  const plain = applyPlainLanguage(translated, lang, plainLanguage);
  const next = applyCurrency(plain, currencySymbol);
  if (next !== current) {
    translatedTextMap.set(node, next);
    node.nodeValue = next;
  } else {
    translatedTextMap.set(node, current);
  }
}

function walkAndLocalize(
  root: Node,
  lang: LangMode,
  currencySymbol: string,
  plainLanguage: boolean,
) {
  if (root.nodeType === Node.TEXT_NODE) {
    localizeTextNode(root as Text, lang, currencySymbol, plainLanguage);
    return;
  }
  if (root.nodeType === Node.ELEMENT_NODE) {
    const el = root as Element;
    localizeAttributes(el, lang, currencySymbol, plainLanguage);
    if (el.hasAttribute('data-no-i18n')) return;
    // Localize placeholder/title/aria-label on descendant elements
    const attrEls = el.querySelectorAll('[placeholder], [title], [aria-label]');
    for (let i = 0; i < attrEls.length; i++) {
      localizeAttributes(attrEls[i], lang, currencySymbol, plainLanguage);
    }
    if (shouldSkipTextElement(el)) return;
  }
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let cur = walker.nextNode();
  while (cur) {
    localizeTextNode(cur as Text, lang, currencySymbol, plainLanguage);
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
          walkAndLocalize(rootEl, prefs.lang, sym, prefs.plainLanguage);
        } else {
          const batch = Array.from(pendingNodes);
          pendingNodes.clear();
          for (const n of batch) {
            if (n.isConnected) walkAndLocalize(n, prefs.lang, sym, prefs.plainLanguage);
          }
        }
        // Drain mutations caused by our own DOM localization so observer never re-triggers on itself
        observer.takeRecords();
      } finally {
        isApplying = false;
      }
    };

    // Initial synchronous sweep on language, currency, or plain-language switch
    isApplying = true;
    walkAndLocalize(rootEl, prefs.lang, sym, prefs.plainLanguage);
    observer.takeRecords();
    isApplying = false;

    if (prefs.lang === 'zh-CN' && sym === '¥' && !prefs.plainLanguage) return;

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
  }, [prefs.lang, prefs.currency, prefs.plainLanguage]);

  const value = useMemo<PreferencesContextValue>(
    () => ({
      prefs,
      resolvedTheme,
      currencySymbol: CURRENCY_SYMBOL[prefs.currency] ?? '¥',
      updatePrefs: (patch) => setPrefs((cur) => ({ ...cur, ...patch })),
      t: (key) => DICT[prefs.lang]?.[key] ?? DICT['zh-CN'][key] ?? key,
      tr: (zhText) =>
        applyPlainLanguage(translateText(zhText, prefs.lang), prefs.lang, prefs.plainLanguage),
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
