// ExecutorBIST sonuçları tek kaynaktan: İngilizce "executorbist" blog yazısındaki tablo.
// Ay kapanınca yalnızca blog yazıları güncellenir; /bist/ sayfası aynı satırları gösterir.
import post from '../content/blog/en/introducing-executorbist.md?raw';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const num = (s: string) => {
  const v = Number(s.replace('−', '-').replace(/[+%]/g, ''));
  return Number.isNaN(v) ? null : v; // açık dönem: "Open period" / "—"
};

export const bistRows = post.split('\n').flatMap((line) => {
  const [month, stocks, ...values] = line.split('|').slice(1, -1).map((c) => c.trim());
  const m = month?.match(/^(\w{3}) (\d{4})$/);
  if (!m || !MONTHS.includes(m[1])) return [];
  const [own, ownTotal, index, indexTotal] = values.map(num);
  return [{ ym: `${m[2]}-${String(MONTHS.indexOf(m[1]) + 1).padStart(2, '0')}`, stocks, own, ownTotal, index, indexTotal }];
});

// Tablo biçimi bozulursa sayfa sessizce boş yayınlanmasın.
if (!bistRows.length) throw new Error('ExecutorBIST: blog yazısındaki tablo okunamadı');

export const bistClosed = bistRows.filter((r) => r.own !== null);
