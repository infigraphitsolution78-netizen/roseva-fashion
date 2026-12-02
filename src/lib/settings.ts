import { unstable_cache } from "next/cache";
import { prisma } from "./prisma";
import {
  DEFAULT_PAYMENT,
  DEFAULT_SEO,
  DEFAULT_SHIPPING,
  DEFAULT_SITE,
  DEFAULT_THEME,
} from "./defaults";

export type SettingsMap = Record<string, unknown>;

// Fetch all settings as { "theme.primaryColor": "#78364D", ... }
export async function getAllSettings(): Promise<SettingsMap> {
  try {
    const rows = await prisma.setting.findMany({ select: { key: true, value: true } });
    const map: SettingsMap = {};
    for (const r of rows) map[r.key] = r.value;
    return map;
  } catch {
    return {};
  }
}

// Get one setting with typed fallback
export async function getSetting<T = unknown>(key: string, fallback: T): Promise<T> {
  const row = await prisma.setting.findUnique({ where: { key } });
  if (!row) return fallback;
  return row.value as T;
}

// Get a group of settings merged over defaults, e.g. getGroup("theme")
export async function getGroup<T extends Record<string, unknown>>(
  prefix: string,
  defaults: T
): Promise<T> {
  let rows: { key: string; value: unknown }[] = [];
  try {
    rows = await prisma.setting.findMany({
      where: { key: { startsWith: `${prefix}.` } },
      select: { key: true, value: true },
    });
  } catch {
    return { ...defaults };
  }
  const merged: Record<string, unknown> = { ...defaults };
  for (const r of rows) {
    const k = r.key.slice(prefix.length + 1);
    merged[k] = r.value;
  }
  return merged as T;
}

export async function setSettings(
  entries: { key: string; value: unknown; group: string }[]
): Promise<void> {
  for (const e of entries) {
    await prisma.setting.upsert({
      where: { key: e.key },
      update: { value: e.value as object, group: e.group },
      create: { key: e.key, value: e.value as object, group: e.group },
    });
  }
}

// Strict variant for cached loaders — throws on DB failure so unstable_cache
// never stores empty/default fallbacks. getGroup keeps its safe fallback for
// non-cached callers.
async function getGroupStrict<T extends Record<string, unknown>>(
  prefix: string,
  defaults: T
): Promise<T> {
  const rows = await prisma.setting.findMany({
    where: { key: { startsWith: `${prefix}.` } },
    select: { key: true, value: true },
  });
  const merged: Record<string, unknown> = { ...defaults };
  for (const r of rows) {
    const k = r.key.slice(prefix.length + 1);
    merged[k] = r.value;
  }
  return merged as T;
}

// Convenience loaders used across the storefront.
// Cached via unstable_cache (tag "settings") and expired by adminRoute
// mutations through revalidateStorefront().
const cachedGroupLoader = <T extends Record<string, unknown>>(prefix: string, defaults: T) =>
  unstable_cache(() => getGroupStrict(prefix, defaults), ["settings", prefix], {
    tags: ["settings"],
    revalidate: 300,
  });

export const loadTheme = () => cachedGroupLoader("theme", DEFAULT_THEME)();
export const loadSite = () => cachedGroupLoader("site", DEFAULT_SITE)();
export const loadShipping = () => cachedGroupLoader("shipping", DEFAULT_SHIPPING)();
export const loadPayment = () => cachedGroupLoader("payment", DEFAULT_PAYMENT)();
export const loadSeo = () => cachedGroupLoader("seo", DEFAULT_SEO)();

export interface ThemeTokens {
  "--color-primary": string;
  "--color-secondary": string;
  "--color-accent": string;
  "--color-bg": string;
  "--color-surface": string;
  "--color-text": string;
  "--color-text-secondary": string;
  "--font-heading": string;
  "--font-body": string;
  "--radius-btn": string;
  "--radius-card": string;
  "--container-width": string;
  "--announcement-bg": string;
  "--announcement-text": string;
}

export function themeToCssVars(theme: typeof DEFAULT_THEME): ThemeTokens {
  return {
    "--color-primary": theme.primaryColor,
    "--color-secondary": theme.secondaryColor,
    "--color-accent": theme.accentColor,
    "--color-bg": theme.backgroundColor,
    "--color-surface": theme.surfaceColor,
    "--color-text": theme.textColor,
    "--color-text-secondary": theme.secondaryTextColor,
    "--font-heading": `'${theme.headingFont}', Georgia, serif`,
    "--font-body": `'${theme.bodyFont}', system-ui, sans-serif`,
    "--radius-btn": theme.buttonRadius,
    "--radius-card": theme.cardRadius,
    "--container-width": theme.containerWidth,
    "--announcement-bg": theme.announcementBg,
    "--announcement-text": theme.announcementText,
  };
}
