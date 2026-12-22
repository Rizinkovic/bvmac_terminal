// Writes short market notes from what is happening in the simulation.
// They describe simulated trading only; they are not real company announcements.
import { computeMetrics } from './metrics.js';

const integer = (n) => Math.round(n).toLocaleString('en-US');

export function instrumentNews(market, x) {
  const metrics = computeMetrics(market, x);
  const change = market.change(x);
  const unit = x.type === 'bond' ? 'bonds' : 'shares';
  const notes = [];
  const add = (topic, title, body) => notes.push({ instrument: x.id, topic, title, body });

  const direction = change > 0.05 ? 'trades higher' : change < -0.05 ? 'trades lower' : 'holds steady';
  add('Price', `${x.short} ${direction} in today's session`,
    `The last simulated price moved ${change.toFixed(2)}% from the previous close, with ${integer(x.volume)} ${unit} exchanged in ${x.tradeCount} transactions.`);

  const buy = x.bids.reduce((s, o) => s + o.quantity, 0);
  const sell = x.asks.reduce((s, o) => s + o.quantity, 0);
  if (buy + sell > 0) {
    add('Order book', buy >= sell ? `Buyers dominate the ${x.short} order book` : `Sellers dominate the ${x.short} order book`,
      `${integer(buy)} ${unit} are bid against ${integer(sell)} offered.`);
  }
  if (metrics.return1M !== null) {
    add('Performance', `${x.short}: ${metrics.return1M >= 0 ? 'gain' : 'decline'} of ${Math.abs(metrics.return1M).toFixed(2)}% over one month`,
      `Average daily volume over the last 30 sessions stands near ${integer(metrics.averageVolume)} ${unit}.`);
  }
  if (x.type === 'equity' && x.dividend) {
    add('Income', `${x.short} dividend yield at ${metrics.dividendYield.toFixed(2)}%`,
      `Based on the last dividend of ${integer(x.dividend)} FCFA per share and the current simulated price.`);
  }
  if (x.type === 'bond') {
    add('Income', `${x.id} offers a current yield of ${metrics.currentYield.toFixed(2)}%`,
      `The line carries a ${x.coupon}% coupon and matures on ${x.maturity}.`);
  }
  return notes;
}

export function marketNews(market, count = 6) {
  return [...market.instruments]
    .sort((a, b) => b.value - a.value)
    .slice(0, count)
    .map((x) => instrumentNews(market, x)[0]);
}
