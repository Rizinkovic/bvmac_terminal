// Reference data and the market simulator. Names are real; every live figure is invented.
'use strict';
const rand = (a, b) => a + Math.random() * (b - a);
const pick = list => list[Math.floor(Math.random() * list.length)];

// [ticker, name, reference price in FCFA (equities) or % of par (bonds), type]
const SECURITIES = [
  ['SEMC', 'Société des Eaux Minérales du Cameroun', 53000],
  ['SAF', 'SAFACAM', 39000],
  ['SOCAP', 'SOCAPALM', 48500],
  ['REG', "La Régionale d'Épargne et de Crédit", 42000],
  ['SIAT', 'SIAT Gabon', 28500],
  ['SCGRE', 'SCG-Ré', 20000],
  ['BANGE', 'BANGE', 228085],
  ['BHC', 'BGFI Holding Corporation', 83000],
  ['ECMR6', 'State of Cameroon 6.25% 2022-2029', 100, 'bond'],
  ['ECM10', 'State of Cameroon 7.25% 2023-2031', 99, 'bond'],
  ['EGA11', 'State of Gabon 7.5% 2024-2031', 100, 'bond'],
  ['ETD01', 'State of Chad 6.5% 2022-2027', 100, 'bond'],
  ['EBD05', 'BDEAC 5.95% 2024-2029', 100.65, 'bond'],
  ['AFC06', 'Alios Finance 7% 2025-2030', 100, 'bond']
].map(([id, name, ref, type = 'stock']) => ({ id, name, ref, type }));

const BROKERS = ['Elite Capital Securities', "L'Archer Capital", 'Afriland Bourse & Investissement', 'DigiCapital',
  'ASCA', 'SG Capital Securities', 'CBC Bourse', 'BGFIBourse', 'Africa Bright Securities', 'Financia Capital', 'Upline Securities']
  .map(name => ({ name, orders: Math.round(rand(20, 90)), trades: Math.round(rand(8, 60)), value: rand(40, 600) * 1e6 }));

const BANKS = ['Afriland First Bank', 'BICEC', 'SCB Cameroun', 'Société Générale Cameroun', 'UBA Cameroon', 'Ecobank Cameroun',
  'CCA-Bank', 'BGFIBank Cameroun', 'Standard Chartered', 'Citibank Cameroon', 'NFC Bank', 'Union Bank of Cameroon', 'BC-PME',
  'Banque Atlantique', 'Commercial Bank Cameroun', 'Access Bank Cameroon', 'La Régionale Bank', 'BANGE Bank Cameroun']
  .map(name => ({ name, offer: rand(1, 30) * 1e9, demand: rand(1, 30) * 1e9, rate: rand(4.6, 6.8), deals: Math.round(rand(1, 12)) }));

// Daily candles: a random walk backwards from the reference price.
function history(sec, days = 260) {
  const vol = sec.type === 'bond' ? 0.002 : 0.012;
  const out = [];
  let close = sec.ref;
  const day = new Date();
  while (out.length < days) {
    day.setDate(day.getDate() - 1);
    if (day.getDay() % 6 === 0) continue; // skip weekends
    const open = close * (1 + rand(-vol, vol));
    out.unshift({ date: new Date(day), open, close, high: Math.max(open, close) * (1 + rand(0, vol / 2)),
      low: Math.min(open, close) * (1 - rand(0, vol / 2)), volume: Math.round(rand(5, sec.type === 'bond' ? 900 : 250)) });
    close = open;
  }
  return out;
}

for (const s of SECURITIES) {
  s.candles = history(s);
  const last = s.candles.at(-1).close;
  s.today = { date: new Date(), open: last, high: last, low: last, close: last, volume: 0 };
  s.candles.push(s.today);
  Object.assign(s, { prev: last, trades: 0, buyers: Math.round(rand(3, 40)), sellers: Math.round(rand(3, 40)),
    bid: Math.round(rand(20, 500)), ask: Math.round(rand(20, 500)) });
}

const TAPE = [];
let pending = 24;

// One simulation step: a few trades, then order books and the money market drift.
function tick() {
  for (let i = 0; i < 3; i++) {
    const s = pick(SECURITIES), t = s.today, step = s.type === 'bond' ? 0.001 : 0.004;
    const limit = x => Math.min(s.prev * 1.1, Math.max(s.prev * 0.9, x)); // BVMAC-style ±10% band
    t.close = limit(t.close * (1 + rand(-step, step)));
    t.high = Math.max(t.high, t.close); t.low = Math.min(t.low, t.close);
    const qty = Math.round(rand(1, 40)), broker = pick(BROKERS);
    t.volume += qty; s.trades++;
    broker.trades++; broker.orders += Math.round(rand(1, 3)); broker.value += qty * unitPrice(s, t.close);
    s.buyers = Math.max(1, s.buyers + Math.round(rand(-2, 2)));
    s.sellers = Math.max(1, s.sellers + Math.round(rand(-2, 2)));
    s.bid = Math.max(5, s.bid + Math.round(rand(-25, 25)));
    s.ask = Math.max(5, s.ask + Math.round(rand(-25, 25)));
    TAPE.unshift({ time: new Date(), id: s.id, qty, price: t.close, broker: broker.name });
  }
  TAPE.length = Math.min(TAPE.length, 40);
  pending = Math.max(4, pending + Math.round(rand(-3, 3)));
  const b = pick(BANKS);
  b.rate = Math.min(7, Math.max(4.5, b.rate + rand(-0.05, 0.05)));
  b.demand = Math.max(5e8, b.demand + rand(-1e9, 1e9)); b.deals++;
}

// Bonds are quoted in % of a 10 000 FCFA nominal.
function unitPrice(sec, price) { return sec.type === 'bond' ? price * 100 : price; }
