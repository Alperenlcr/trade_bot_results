import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { getPath, useTranslations, type Lang } from '../i18n/utils';
import { parseCsv, parseTs } from './csv';
import { groupPerf } from './perf';
import { latestVersion, loadVersions, switchPoints } from './versions';
import { bots, type Bot, type BotKey } from '../data/products';

// data/ lives at the repo root (untouched — a daily external automation
// updates data/ExecutorBTC/tables/*.csv and pushes directly to it). Resolved from the
// cwd, not import.meta.url: Astro 7 bundles this file into dist/.prerender/.
const ROOT = process.cwd();
const BTC_DIR = path.join(ROOT, 'data', 'ExecutorBTC'); // ortak metinler ve ayarlar da burada

export interface MonthlyRow { m: string; p: number; b: number }
export interface YearlyRow { y: string; p: number; b: number }
export interface TradeRow { type: string; start: string; entry: number; end: string; exit: number; dur: number; pnl: number | null }
export interface SeriesPoint { t: number; p: number; b: number }

export interface VersionInfo {
  current: string;          // bu sayfanın sürümü
  latest: string;           // güncel sürüm
  dir: string;              // CSV'lerin /data/ExecutorBTC/<dir>/ klasörü
  isLatest: boolean;
  leverage: number;
  retiredAt?: string;       // arşiv sayfasında: sürümün bırakıldığı gün
  paths: Record<string, string>; // sürüm id → bu dildeki sayfa adresi
  switches: { from: string; to: string; date: string }[];
}

export interface SiteInitialData {
  bot: Bot;
  version: VersionInfo;
  i18n: Record<string, Record<string, any>>;
  config: Record<string, any>;
  monthly: MonthlyRow[];
  yearly: YearlyRow[];
  trades: TradeRow[];
  defaultTf: string;
  allEnds: [SeriesPoint, SeriesPoint];
  heroAnnual: number | null;
  heroWorst1Y: number | null;
}

const readJson = (file: string): any => (existsSync(file) ? JSON.parse(readFileSync(file, 'utf-8')) : {});

const DEFAULT_TF = '1y';

// Yalnızca istenen dilin metinleri gömülür (island prop'u 4 dil taşımasın). SSS
// ve takipçi kartı etiketleri sitenin geri kalanıyla aynı kaynaktan, src/i18n/{lang}.json'dan gelir.
export function loadSiteData(lang: Lang, botKey: BotKey, versionId?: string): SiteInitialData {
  const bot = bots[botKey];
  const dataDir = path.join(ROOT, 'data', bot.name);
  const vs = loadVersions(bot.name);
  const latest = latestVersion(vs);
  const cur = vs.find((v) => v.id === versionId) ?? latest;
  const dir = cur.dir;
  const readCsvV = (name: string) => parseCsv(readFileSync(path.join(dataDir, dir, name), 'utf-8'));
  const paths = Object.fromEntries(vs.map((v) => [v.id, getPath(bot.key, lang, v.id === latest.id ? undefined : v.id)]));
  const version: VersionInfo = { current: cur.id, latest: latest.id, dir, isLatest: cur.id === latest.id, leverage: cur.leverage ?? 2, retiredAt: cur.retiredAt, paths, switches: switchPoints(vs) };
  // Diğer botlar BTC metinlerini devralır, yalnızca farklı olanları kendi i18n.json'larında tutar.
  const dash = readJson(path.join(BTC_DIR, 'i18n.json'));
  const own = botKey === 'btc' ? {} : readJson(path.join(dataDir, 'i18n.json'))[lang];
  const site = useTranslations(lang);
  // {lev} = sürümün kaldıracı, {max} = tavsiye edilen üst sınır (lev+1); metinlerde sürüme göre doldurulur.
  const levVars: Record<string, string> = { lev: String(version.leverage), max: String(version.leverage + 1) };
  const fillLev = <T,>(v: T): T => typeof v === 'string' ? v.replace(/\{(lev|max)\}/g, (_, k) => levVars[k]) as T
    : Array.isArray(v) ? v.map(fillLev) as T
    : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fillLev(x)])) as T : v;
  const i18n = { [lang]: fillLev({
    ...dash[lang], faq: site.faq.items,
    stat_portfolio: site.hero.stats.portfolio, stat_followers: site.hero.stats.followers,
    ...own,
  }) };
  const config = { ...readJson(path.join(BTC_DIR, 'config.json')), ...readJson(path.join(dataDir, 'config.json')) };
  // Binance + Bybit AUM ve takipçi sayısı toplamı (scripts/fetch-{binance,bybit}-stats.mjs);
  // hiçbir dosya yoksa takipçi kartı gizlenir.
  const exchangeStats = ['binance.json', 'bybit.json'].map((f) => path.join(dataDir, f)).filter(existsSync)
    .map((f) => JSON.parse(readFileSync(f, 'utf-8')) as { portfolioUsd: number; followers: number });
  if (exchangeStats.length) config.followerStats = {
    portfolioUsd: exchangeStats.reduce((sum, x) => sum + x.portfolioUsd, 0),
    followers: exchangeStats.reduce((sum, x) => sum + x.followers, 0),
  };

  const monthly: MonthlyRow[] = readCsvV('monthly.csv').rows.map((r) => ({ m: r[0], p: +r[1], b: +r[2] }));
  const yearly: YearlyRow[] = readCsvV('yearly.csv').rows.map((r) => ({ y: r[0], p: +r[1], b: +r[2] }));
  const trades: TradeRow[] = readCsvV('trades.csv').rows.map((r) => ({
    type: r[0], start: r[1], entry: +r[2], end: r[3], exit: +r[4], dur: +r[5],
    pnl: r[6] === '' ? null : +r[6],
  }));

  // Grafik serileri gömülmez (sayfanın ~%70'iydi); App bunları açılışta fetch eder.
  // Hero istatistikleri yalnızca all.csv'nin ilk ve son noktasına bakar, SSR'da hazır olsun diye onlar gömülür.
  const allRows = readCsvV('all.csv').rows;
  const pt = (r: string[]): SeriesPoint => ({ t: parseTs(r[0]), p: +r[1], b: +r[2] });
  const allEnds: [SeriesPoint, SeriesPoint] = [pt(allRows[0]), pt(allRows[allRows.length - 1])];

  // Hero'daki yıllık getiri / en kötü 1 yıl da SSR'da hazır olsun (JS'siz ziyaretçi ve arama motorları '···' görmesin).
  const { annual: heroAnnual, worst1Y: heroWorst1Y } = groupPerf(readCsvV('performance.csv'));

  return { bot, version, i18n, config, monthly, yearly, trades, defaultTf: DEFAULT_TF, allEnds, heroAnnual, heroWorst1Y };
}
