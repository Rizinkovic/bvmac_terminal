// The simulated exchange: order books, matching, trades, brokers and market statistics.
// This file has no screen code, so it can be tested with Node.
import { createRandom } from './random.js';
import { buildHistory, dateKey, roundToTick } from './history.js';
import { EQUITIES, BONDS, BROKERS, INDEX_REFERENCE } from '../data/reference.js';

export const PRICE_LIMIT = 0.1;          // a price cannot move more than 10% in a day
export const MARKET_HOURS = { open: 9, close: 15.5 }; // computer time, Monday to Friday
const ORDER_LIFETIME_MS = 15 * 60000;
const INVESTOR_COUNT = 900;
const TAPE_SIZE = 300;

export function isWithinMarketHours(date) {
  const hour = date.getHours() + date.getMinutes() / 60;
  return date.getDay() >= 1 && date.getDay() <= 5 && hour >= MARKET_HOURS.open && hour < MARKET_HOURS.close;
}

function createInstruments() {
  const equities = EQUITIES.map((e) => ({
    ...e, type: 'equity', tick: 5, referencePrice: e.price, activity: e.weight * 3,
    averageVolume: Math.round(220 * e.weight),
  }));
  const bonds = BONDS.map((b) => {
    const size = Math.max(0.15, Math.min(1.2, b.outstanding / 80e9));
    return {
      ...b, type: 'bond', tick: 0.05, referencePrice: 100, activity: size * 0.6,
      averageVolume: Math.round(300 * size),
    };
  });
  return [...equities, ...bonds];
}

export class Market {
  constructor(now = new Date(), seed = now.getTime()) {
    this.random = createRandom(seed);
    this.instruments = createInstruments();
    this.byId = new Map(this.instruments.map((i) => [i.id, i]));
    this.brokers = BROKERS.map((b) => ({ ...b }));
    this.tape = [];
    this.nextId = 1;
    for (const instrument of this.instruments) instrument.history = buildHistory(instrument, now);
    this.startDay(now);
  }

  // Resets everything that only lasts one trading day.
  startDay(now) {
    this.day = dateKey(now);
    this.tape = [];
    this.tradeCount = 0;
    this.totalValue = 0;
    this.totalVolume = 0;
    for (const broker of this.brokers) Object.assign(broker, { trades: 0, value: 0, bought: 0, sold: 0, orders: 0 });
    for (const instrument of this.instruments) {
      const previous = instrument.history.at(-1)?.close ?? instrument.referencePrice;
      Object.assign(instrument, {
        previousClose: previous, last: previous, open: null, high: previous, low: previous,
        volume: 0, value: 0, tradeCount: 0, bids: [], asks: [], trades: [],
      });
    }
  }

  // Money exchanged for a quantity. Bond prices are a percentage of the nominal value.
  amount(instrument, price, quantity) {
    return instrument.type === 'bond' ? (price / 100) * instrument.nominal * quantity : price * quantity;
  }

  // Replays the last hours so that the screens are already busy at start-up.
  warmUp(now, hours = 6) {
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const start = Math.max(midnight, now.getTime() - hours * 3600000);
    const steps = 700;
    for (let i = 0; i < steps; i++) this.step(new Date(start + ((now.getTime() - start) * i) / steps));
    this.step(now);
  }

  step(now) {
    if (dateKey(now) !== this.day) this.rollDay(now);
    const time = now.getTime();
    this.expireOrders(time);
    this.settle(time);
    const newOrders = this.random.int(1, 5);
    for (let i = 0; i < newOrders; i++) {
      this.placeRandomOrder(this.random.weighted(this.instruments, (x) => x.activity), time);
    }
  }

  // At midnight (computer time) today's trades become one more history bar.
  rollDay(now) {
    for (const x of this.instruments) {
      const weekday = new Date(`${this.day}T12:00:00`).getDay();
      const isNewBar = (x.history.at(-1)?.time ?? '') < this.day;
      if (weekday !== 0 && weekday !== 6 && isNewBar) x.history.push(this.todayBar(x));
    }
    this.startDay(now);
  }

  todayBar(x) {
    return { time: this.day, open: x.open ?? x.previousClose, high: x.high, low: x.low, close: x.last, volume: x.volume };
  }

  placeRandomOrder(instrument, time) {
    const random = this.random;
    const isBond = instrument.type === 'bond';
    const side = random.chance(0.5) ? 'buy' : 'sell';
    const spread = isBond ? 0.0012 : 0.006;
    // Orders drift back towards yesterday's close so prices stay realistic.
    const pull = (instrument.previousClose - instrument.last) / instrument.last;
    const offset = random.normal() * spread + pull * 0.15 + (side === 'buy' ? -spread : spread) * 0.3;
    const lowest = instrument.previousClose * (1 - PRICE_LIMIT);
    const highest = instrument.previousClose * (1 + PRICE_LIMIT);
    let price = roundToTick(Math.min(highest, Math.max(lowest, instrument.last * (1 + offset))), instrument.tick);
    if (price > highest) price = roundToTick(price - instrument.tick, instrument.tick);
    if (price < lowest) price = roundToTick(price + instrument.tick, instrument.tick);

    const broker = random.weighted(this.brokers, (b) => b.weight);
    broker.orders++;
    const order = {
      id: this.nextId++, side, price, time, broker: broker.id,
      investor: random.int(1, INVESTOR_COUNT),
      quantity: Math.max(1, Math.round(Math.exp(random.normal() * 0.9) * (isBond ? 25 : 6))),
    };
    this.match(instrument, order);
  }

  // Price/time priority: trade against the best opposite orders, keep the rest in the book.
  match(instrument, order) {
    const opposite = order.side === 'buy' ? instrument.asks : instrument.bids;
    const crosses = (best) => (order.side === 'buy' ? order.price >= best.price : order.price <= best.price);
    while (order.quantity > 0 && opposite.length && crosses(opposite[0])) {
      const resting = opposite[0];
      const quantity = Math.min(order.quantity, resting.quantity);
      const [buy, sell] = order.side === 'buy' ? [order, resting] : [resting, order];
      this.recordTrade(instrument, resting.price, quantity, buy, sell, order.time);
      order.quantity -= quantity;
      resting.quantity -= quantity;
      if (resting.quantity === 0) opposite.shift();
    }
    if (order.quantity === 0) return;
    const book = order.side === 'buy' ? instrument.bids : instrument.asks;
    book.push(order);
    book.sort((a, b) => (order.side === 'buy' ? b.price - a.price : a.price - b.price) || a.id - b.id);
  }

  recordTrade(instrument, price, quantity, buy, sell, time) {
    const value = this.amount(instrument, price, quantity);
    const trade = {
      id: this.nextId++, instrument: instrument.id, price, quantity, value, time,
      buyBroker: buy.broker, sellBroker: sell.broker, buyer: buy.investor, seller: sell.investor,
      status: 'Processing', settlesAt: time + this.random.int(4000, 20000),
    };
    instrument.open ??= price;
    instrument.last = price;
    instrument.high = Math.max(instrument.high, price);
    instrument.low = Math.min(instrument.low, price);
    instrument.volume += quantity;
    instrument.value += value;
    instrument.tradeCount++;
    instrument.trades.push(trade);
    this.tape.unshift(trade);
    if (this.tape.length > TAPE_SIZE) this.tape.pop();
    this.tradeCount++;
    this.totalValue += value;
    this.totalVolume += quantity;

    for (const [brokerId, side] of [[buy.broker, 'bought'], [sell.broker, 'sold']]) {
      const broker = this.brokers.find((b) => b.id === brokerId);
      broker.trades++;
      broker.value += value;
      broker[side] += value;
    }
  }

  expireOrders(time) {
    for (const x of this.instruments) {
      x.bids = x.bids.filter((o) => time - o.time < ORDER_LIFETIME_MS);
      x.asks = x.asks.filter((o) => time - o.time < ORDER_LIFETIME_MS);
    }
  }

  settle(time) {
    for (const trade of this.tape) if (trade.settlesAt <= time) trade.status = 'Executed';
  }

  change(instrument) {
    return ((instrument.last - instrument.previousClose) / instrument.previousClose) * 100;
  }

  // Index weighted by market capitalisation, scaled to the real reference level.
  indexValue(priceOf = (x) => x.last) {
    const equities = this.instruments.filter((x) => x.type === 'equity');
    const total = equities.reduce((sum, x) => sum + priceOf(x) * x.shares, 0);
    const reference = equities.reduce((sum, x) => sum + x.referencePrice * x.shares, 0);
    return (INDEX_REFERENCE * total) / reference;
  }

  // Demand = money waiting on the buy side of the book.
  demand(instrument) {
    return instrument.bids.reduce((sum, o) => sum + this.amount(instrument, o.price, o.quantity), 0);
  }

  stats() {
    const buyers = new Set();
    const sellers = new Set();
    let pending = 0;
    let buyQuantity = 0;
    let sellQuantity = 0;
    for (const x of this.instruments) {
      for (const o of x.bids) { buyers.add(o.investor); buyQuantity += o.quantity; }
      for (const o of x.asks) { sellers.add(o.investor); sellQuantity += o.quantity; }
      pending += x.bids.length + x.asks.length;
    }
    let ongoing = 0;
    for (const t of this.tape) {
      if (t.status !== 'Processing') continue;
      ongoing++;
      buyers.add(t.buyer);
      sellers.add(t.seller);
    }
    return {
      ongoing, pending, buyers: buyers.size, sellers: sellers.size, buyQuantity, sellQuantity,
      trades: this.tradeCount, volume: this.totalVolume, value: this.totalValue,
    };
  }
}
