// Writes short market notes from what is happening in the simulation.
// They describe simulated trading only; they are not real company announcements.
import { computeMetrics } from './metrics.js';
import { t, locale } from '../i18n.js';
import { number, percent, day } from '../ui/format.js';

const integer = (n) => Math.round(n).toLocaleString(locale());

export function instrumentNews(market, x) {
  const metrics = computeMetrics(market, x);
  const change = market.change(x);
  const unit = t(x.type === 'bond' ? 'bonds' : 'shares');
  const notes = [];
  const add = (topic, title, body, values) => notes.push({ instrument: x.id, topic: t(topic), title: t(title, values), body: t(body, values) });

  const direction = change > 0.05 ? '{name} trades higher in today\'s session' : change < -0.05 ? '{name} trades lower in today\'s session' : '{name} holds steady in today\'s session';
  add('Price', direction, 'The last simulated price moved {change} from the previous close, with {volume} {unit} exchanged in {count} transactions.',
    { name: x.short, change: percent(change), volume: integer(x.volume), unit, count: x.tradeCount });

  const buy = x.bids.reduce((s, o) => s + o.quantity, 0);
  const sell = x.asks.reduce((s, o) => s + o.quantity, 0);
  if (buy + sell > 0) {
    add('Order book', buy >= sell ? 'Buyers dominate the {name} order book' : 'Sellers dominate the {name} order book',
      '{buy} {unit} are bid against {sell} offered.', { name: x.short, buy: integer(buy), sell: integer(sell), unit });
  }
  if (metrics.return1M !== null) {
    add('Performance', metrics.return1M >= 0 ? '{name}: gain of {change} over one month' : '{name}: decline of {change} over one month',
      'Average daily volume over the last 30 sessions stands near {volume} {unit}.',
      { name: x.short, change: percent(Math.abs(metrics.return1M)), volume: integer(metrics.averageVolume), unit });
  }
  if (x.type === 'equity' && x.dividend) {
    add('Income', '{name} dividend yield at {rate}', 'Based on the last dividend of {dividend} FCFA per share and the current simulated price.',
      { name: x.short, rate: percent(metrics.dividendYield), dividend: integer(x.dividend) });
  }
  if (x.type === 'bond') {
    add('Income', '{name} offers a current yield of {rate}', 'The line carries a {coupon} coupon and matures on {date}.',
      { name: x.id, rate: percent(metrics.currentYield), coupon: number(x.coupon, Number.isInteger(x.coupon) ? 0 : 2) + t('%'), date: day(x.maturity) });
  }
  return notes;
}

export function marketNews(market, count = 6) {
  return [...market.instruments]
    .sort((a, b) => b.value - a.value)
    .slice(0, count)
    .map((x) => instrumentNews(market, x)[0]);
}
