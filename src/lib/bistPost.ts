// ExecutorBIST blog yazısındaki {{…}} işaretlerini data/ExecutorBIST/tables/monthly.csv'den doldurur.
// İşaretler: table, return, index, period, months, positive, bestMonth, best, worstMonth, worst, lead, openNote.
import { bistClosed, bistRows } from '../data/bist';
import { useTranslations, type Lang } from '../i18n/utils';

const locales = { en: 'en-US', tr: 'tr-TR', ar: 'ar-u-nu-latn', zh: 'zh-Hans-u-nu-latn' };

const text = {
  en: {
    period: (a: string, b: string) => `${a} to ${b}`,
    lead: (n: string, ahead: boolean) => `ExecutorBIST finished the period <strong>about ${n} points</strong> ${ahead ? 'ahead of' : 'behind'} the BIST 100.`,
    openNote: (m: string) => `${m} is still an open period; its return will be added to the table at the end of the month.`,
  },
  tr: {
    period: (a: string, b: string) => `${a}–${b}`,
    lead: (n: string, ahead: boolean) => `ExecutorBIST, BIST 100’ün <strong>yaklaşık ${n} puan</strong> ${ahead ? 'önünde' : 'gerisinde'} dönemi tamamlamıştır.`,
    openNote: (m: string) => `${m} dönemi henüz açık olduğu için getirisi ay sonunda tabloya eklenecektir.`,
  },
  ar: {
    period: (a: string, b: string) => `${a} إلى ${b}`,
    lead: (n: string, ahead: boolean) => `وأنهى ExecutorBIST الفترة ${ahead ? 'متقدمًا على' : 'متأخرًا عن'} BIST 100 <strong>بنحو ${n} نقطة</strong>.`,
    openNote: (m: string) => `لا تزال فترة ${m} مفتوحة، وستُضاف عوائدها إلى الجدول في نهاية الشهر.`,
  },
  zh: {
    period: (a: string, b: string) => `${a}至 ${b}`,
    lead: (n: string, ahead: boolean) => `ExecutorBIST 在此期间${ahead ? '领先' : '落后'} BIST 100 <strong>约 ${n} 个百分点</strong>。`,
    openNote: (m: string) => `${m}仍为未结束周期，其收益将在月底补充到表中。`,
  },
};

export function fillBist(html: string, lang: Lang) {
  const b = useTranslations(lang).bist;
  const locale = locales[lang];
  const num = (v: number, digits: number) => Math.abs(v).toLocaleString(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const sign = (v: number) => (v < 0 ? '−' : '+');
  const cell = (v: number) => `${sign(v)}${num(v, 2)}%`;
  const pct = (v: number) => (lang === 'tr' ? `%${sign(v)}${num(v, 2)}` : cell(v));

  const date = (ym: string, opts: Intl.DateTimeFormatOptions) => new Date(`${ym}-15`).toLocaleDateString(locale, opts);
  const first = bistClosed[0];
  const last = bistClosed.at(-1)!;
  const oneYear = first.ym.slice(0, 4) === last.ym.slice(0, 4);
  // Çincede Intl "一月" üretiyor; yazıda "1 月" biçimi kullanılıyor.
  const full = (ym: string) => (lang === 'zh' ? `${ym.slice(0, 4)} 年 ${Number(ym.slice(5))} 月` : date(ym, { month: 'long', year: 'numeric' }));
  const month = (ym: string) => (!oneYear ? full(ym) : lang === 'zh' ? `${Number(ym.slice(5))} 月` : date(ym, { month: 'long' }));
  // "January to November 2026"; yıl değişirse iki uçta da yıl yazılır. Çincede yıl başta.
  const range = !oneYear ? text[lang].period(full(first.ym), full(last.ym))
    : lang === 'zh' ? `${first.ym.slice(0, 4)} 年 ${text.zh.period(month(first.ym), month(last.ym))}`
    : `${text[lang].period(month(first.ym), month(last.ym))} ${first.ym.slice(0, 4)}`;

  const own = bistClosed.map((r) => r.own!);
  const best = bistClosed[own.indexOf(Math.max(...own))];
  const worst = bistClosed[own.indexOf(Math.min(...own))];
  const lead = last.ownTotal! - last.indexTotal!;
  const open = bistRows.find((r) => r.own === null);

  const head = [b.month, b.stocks, ...['ExecutorBIST', 'BIST 100'].flatMap((n) => [`${n} ${b.monthly}`, `${n} ${b.cumulative}`])];
  const rows = bistRows.map((r) => [
    lang === 'zh' ? full(r.ym) : date(r.ym, { month: lang === 'en' ? 'short' : 'long', year: 'numeric' }), r.stocks,
    ...[[r.own, r.ownTotal], [r.index, r.indexTotal]].flatMap((pair) => pair.map((v, i) => (v === null ? (i === 0 ? b.open : '—') : cell(v)))),
  ]);
  const tr = (cells: string[], tag: 'th' | 'td') => `<tr>${cells.map((c) => `<${tag}>${c}</${tag}>`).join('')}</tr>`;

  const values: Record<string, string> = {
    table: `<table><thead>${tr(head, 'th')}</thead><tbody>${rows.map((r) => tr(r, 'td')).join('')}</tbody></table>`,
    // Türkçede pozitif toplam getiri artısız yazılır: %80,72
    return: lang === 'tr' && last.ownTotal! >= 0 ? `%${num(last.ownTotal!, 2)}` : pct(last.ownTotal!),
    index: pct(last.indexTotal!),
    period: range,
    months: String(bistClosed.length),
    positive: String(own.filter((v) => v > 0).length),
    bestMonth: month(best.ym),
    best: pct(best.own!),
    worstMonth: month(worst.ym),
    worst: pct(worst.own!),
    lead: text[lang].lead(num(lead, 1), lead >= 0),
    openNote: open ? text[lang].openNote(full(open.ym)) : '',
  };

  return html
    .replace(/<p>\{\{table\}\}<\/p>/g, values.table)
    .replace(/\{\{(\w+)\}\}/g, (match, key) => {
      if (!(key in values)) throw new Error(`blog: bilinmeyen ExecutorBIST işareti ${match}`);
      return values[key];
    });
}
