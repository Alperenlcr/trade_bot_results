// Pulls the lead-trader AUM and current copier count from Binance's public copy-trading API
// into data/<bot>/binance.json (hero follower card). Run daily by .github/workflows/indices.yml.
// On any error it exits non-zero without touching the existing file.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const PORTFOLIOS = { ExecutorBTC: '4965482140792366337', ExecutorGOLD: '5377666701881815553' };

for (const [bot, id] of Object.entries(PORTFOLIOS)) {
  const res = await fetch(
    `https://www.binance.com/bapi/futures/v1/friendly/future/copy-trade/lead-portfolio/detail?portfolioId=${id}`,
    { headers: { 'User-Agent': 'Mozilla/5.0', clienttype: 'web' } },
  );
  if (!res.ok) throw new Error(`${bot}: HTTP ${res.status}`);
  const { code, data } = await res.json();
  const aum = Number(data?.aumAmount);
  const copiers = data?.currentCopyCount;
  if (code !== '000000' || !Number.isFinite(aum) || !Number.isInteger(copiers)) {
    throw new Error(`${bot}: unexpected response: code=${code} aum=${data?.aumAmount} copiers=${copiers}`);
  }
  const stats = { portfolioUsd: Math.round(aum), followers: copiers };
  writeFileSync(fileURLToPath(new URL(`../data/${bot}/binance.json`, import.meta.url)), JSON.stringify(stats) + '\n');
  console.log('[fetch-binance-stats]', bot, stats);
}
