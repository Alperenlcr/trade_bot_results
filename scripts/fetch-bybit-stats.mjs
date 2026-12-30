// Pulls the Bybit lead-trader AUM and current follower count into data/<bot>/bybit.json (hero follower
// card; loadSiteData sums it with data/<bot>/binance.json). Run daily by .github/workflows/indices.yml.
// Bybit's API sits behind Akamai bot protection that rejects plain HTTP clients (403), so the call
// is made from inside a real headless Chrome tab after opening the leader page (sets the cookies).
// On any error it exits non-zero without touching the existing file.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const LEADERS = { ExecutorBTC: '/wQF7+GkKrFNJGsT/+8rhw==', ExecutorGOLD: '3pobcFNwUg/TJBu+EYGZaQ==' };
const PORT = 9335;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const profile = mkdtempSync(path.join(tmpdir(), 'bybit-'));
const chrome = spawn(process.env.CHROME ?? 'google-chrome-stable', [
  '--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--no-first-run',
  '--user-agent=Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36',
  'about:blank',
], { stdio: 'ignore' });

try {
  let tab;
  for (let i = 0; i < 20 && !tab; i++) {
    await sleep(500);
    tab = await fetch(`http://127.0.0.1:${PORT}/json`).then((r) => r.json()).then((l) => l.find((t) => t.type === 'page')).catch(() => null);
  }
  if (!tab) throw new Error('Chrome did not start');
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0; const pending = {};
  ws.onmessage = (e) => { const m = JSON.parse(e.data); pending[m.id]?.[0](m.result); delete pending[m.id]; };
  // Chrome çöker/bağlantı koparsa bekleyen istekler sonsuza kadar asılı kalmasın.
  ws.onclose = () => { for (const k in pending) pending[k][1](new Error('DevTools connection closed')); };
  const send = (method, params) => new Promise((r, j) => {
    const n = ++id; pending[n] = [r, j];
    setTimeout(() => { if (pending[n]) { delete pending[n]; j(new Error(`${method} timed out`)); } }, 30000).unref();
    ws.send(JSON.stringify({ id: n, method, params }));
  });

  for (const [bot, mark] of Object.entries(LEADERS)) {
    const leader = encodeURIComponent(mark);
    await send('Page.navigate', { url: `https://www.bybit.com/en/copyTrade/trade-center/detail?leaderMark=${leader}` });
    const api = `/x-api/fapi/beehive/private/v1/pub-leader/info?leaderMark=${leader}`;
    const get = async (url) => {
      for (let i = 0; i < 6; i++) { // Akamai cookies can take a few seconds to settle
        await sleep(3000);
        const { result } = await send('Runtime.evaluate', {
          expression: `fetch(${JSON.stringify(url)}).then((r) => r.ok ? r.text() : null)`, awaitPromise: true, returnByValue: true,
        });
        if (result?.value) return JSON.parse(result.value);
      }
      throw new Error(`${bot}: API kept returning an error`);
    };

    const { retCode, result: d } = await get(api);
    // Bybit'in AUM'u yalnızca takipçilerin parası; liderin kendi varlığı sayfada "Total Assets" olarak durur
    // (cüzdan + açık pozisyon). Binance'in aumAmount'u ikisini de içerdiği için burada toplanır.
    // Sayfa önce yalnızca cüzdan bakiyesini yazar, açık pozisyon yüklenince günceller: oturmasını bekle.
    await sleep(15000);
    const { result: text } = await send('Runtime.evaluate', {
      expression: `document.body.innerText.match(/Total Assets\\s+([\\d,.]+) USDT/)?.[1]`, returnByValue: true,
    });
    const own = Number(text?.value?.replaceAll(',', '')); // okunamazsa NaN → aşağıda hata
    const aum = Number(d?.aumE8) / 1e8 + own;
    const followers = Number(d?.currentFollowerCount);
    if (retCode !== 0 || !Number.isFinite(aum) || !Number.isInteger(followers)) {
      throw new Error(`${bot}: unexpected response: retCode=${retCode} aumE8=${d?.aumE8} totalAssets=${own} followers=${d?.currentFollowerCount}`);
    }
    const stats = { portfolioUsd: Math.round(aum), followers };
    writeFileSync(fileURLToPath(new URL(`../data/${bot}/bybit.json`, import.meta.url)), JSON.stringify(stats) + '\n');
    console.log('[fetch-bybit-stats]', bot, stats);
  }
  ws.close();
} finally {
  chrome.kill();
  await sleep(300);
  rmSync(profile, { recursive: true, force: true });
}
