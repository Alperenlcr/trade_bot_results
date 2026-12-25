// ExecutorBIST sonuçları: data/ExecutorBIST/tables/monthly.csv. Ay kapanınca oraya işlenir.
// STOCKS boşlukla ayrılır; açık dönemin getiri sütunları boş bırakılır.
import csv from '../../data/ExecutorBIST/tables/monthly.csv?raw';
import { parseCsv } from '../lib/csv';

const num = (s: string) => (s === '' ? null : Number(s));

export const bistRows = parseCsv(csv).rows.map(([ym, stocks, own, ownTotal, index, indexTotal]) => ({
  ym, stocks: stocks.split(' ').join(', '), own: num(own), ownTotal: num(ownTotal), index: num(index), indexTotal: num(indexTotal),
}));

export const bistClosed = bistRows.filter((r) => r.own !== null);

// Dosya boş ya da bozuksa sayfa sessizce yanlış yayınlanmasın.
if (!bistClosed.length || bistRows.some((r) => !/^\d{4}-\d{2}$/.test(r.ym) || [r.own, r.ownTotal, r.index, r.indexTotal].some(Number.isNaN)))
  throw new Error('ExecutorBIST: data/ExecutorBIST/tables/monthly.csv okunamadı');
