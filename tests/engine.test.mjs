// Checks that the simulation follows its own market rules. Run with: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { Market, PRICE_LIMIT, isWithinMarketHours } from '../src/renderer/js/engine/market.js';
import { MoneyMarket } from '../src/renderer/js/engine/moneyMarket.js';
import { computeMetrics } from '../src/renderer/js/engine/metrics.js';
import { instrumentNews, marketNews } from '../src/renderer/js/engine/news.js';
import { BANKS, BROKERS, EQUITIES, BONDS } from '../src/renderer/js/data/reference.js';

const NOW = new Date(2026, 11, 22, 11, 0, 0);

test('reference data is complete and unique', () => {
  assert.equal(BANKS.length, 18);
  assert.equal(EQUITIES.length, 8);
  for (const list of [BANKS, BROKERS, [...EQUITIES, ...BONDS]]) {
    assert.equal(new Set(list.map((x) => x.id)).size, list.length);
  }
});

test('history bars are consistent and identical between launches', () => {
  const a = new Market(NOW, 1);
  const b = new Market(NOW, 2);
  for (const x of a.instruments) {
    assert.deepEqual(x.history, b.byId.get(x.id).history);
    assert.ok(x.history.length > 0, x.id);
    for (const bar of x.history) {
      assert.ok(bar.low <= Math.min(bar.open, bar.close) && bar.high >= Math.max(bar.open, bar.close), x.id);
      assert.ok(bar.close > 0 && bar.volume >= 0);
    }
  }
});

test('order books never cross and prices respect the daily limit', () => {
  const market = new Market(NOW, 42);
  market.warmUp(NOW);
  for (let i = 1; i <= 2000; i++) market.step(new Date(NOW.getTime() + i * 1500));
  for (const x of market.instruments) {
    if (x.bids.length && x.asks.length) assert.ok(x.bids[0].price < x.asks[0].price, x.id);
    assert.ok(Math.abs(x.last / x.previousClose - 1) <= PRICE_LIMIT + 1e-9, x.id);
  }
  const stats = market.stats();
  assert.ok(stats.trades > 0 && stats.buyers > 0 && stats.sellers > 0 && stats.pending > 0);
  const brokerTrades = market.brokers.reduce((s, b) => s + b.trades, 0);
  assert.equal(brokerTrades, stats.trades * 2);
});

test('a new day rolls today into history', () => {
  const market = new Market(NOW, 7);
  market.warmUp(NOW);
  const before = market.instruments[0].history.length;
  market.step(new Date(2026, 11, 23, 9, 0, 0));
  assert.equal(market.instruments[0].history.length, before + 1);
  assert.equal(market.day, '2026-12-23');
});

test('metrics and news work for every instrument, on any computer date', () => {
  for (const date of [NOW, new Date(2026, 10, 2, 8), new Date(2030, 0, 1, 0, 0, 1)]) {
    const market = new Market(date, 3);
    market.warmUp(date);
    for (const x of market.instruments) {
      for (const value of Object.values(computeMetrics(market, x))) {
        assert.ok(value === null || Number.isFinite(value), `${x.id} ${value}`);
      }
      assert.ok(instrumentNews(market, x).length > 0);
    }
    assert.equal(marketNews(market).length, 6);
  }
});

test('money market deals balance', () => {
  const money = new MoneyMarket(NOW, 5);
  money.warmUp(NOW);
  const lent = money.banks.reduce((s, b) => s + b.lent, 0);
  const borrowed = money.banks.reduce((s, b) => s + b.borrowed, 0);
  assert.equal(lent, borrowed);
  assert.ok(money.dealCount > 0);
  assert.ok(money.deals.every((d) => d.lender !== d.borrower));
});

test('market hours are Monday to Friday, daytime', () => {
  assert.equal(isWithinMarketHours(NOW), true);
  assert.equal(isWithinMarketHours(new Date(2026, 11, 26, 11)), false);
  assert.equal(isWithinMarketHours(new Date(2026, 11, 22, 1)), false);
});

test('the logo fetcher picks a real image and ignores error pages', async () => {
  const { findLogo, iconLinks } = await import('../scripts/fetch-logos.mjs');
  const html = '<link rel="icon" href="/small.ico"><link rel="apple-touch-icon" href="big.png">';
  assert.deepEqual(iconLinks(html, 'https://a.cm/'), ['https://a.cm/big.png', 'https://a.cm/small.ico']);

  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    if (url === 'https://a.cm/') return new Response(html);
    if (url === 'https://a.cm/big.png') return new Response('not found', { status: 404 });
    return new Response(new Uint8Array(1000), { headers: { 'content-type': 'image/x-icon' } });
  };
  try {
    const logo = await findLogo('a.cm');
    assert.equal(logo.url, 'https://a.cm/small.ico');
    assert.equal(logo.extension, 'ico');
  } finally {
    globalThis.fetch = realFetch;
  }
});
