// Simulated interbank money market between the banks of Cameroon. Amounts are in FCFA.
import { createRandom } from './random.js';
import { dateKey } from './history.js';
import { BANKS, BEAC_RATES } from '../data/reference.js';

export const TENORS = [
  { id: 'O/N', days: 1, premium: -0.25, weight: 3 },
  { id: '7D', days: 7, premium: 0, weight: 5 },
  { id: '1M', days: 30, premium: 0.35, weight: 2 },
  { id: '3M', days: 90, premium: 0.75, weight: 1 },
];
const REQUEST_LIFETIME_MS = 10 * 60000;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export class MoneyMarket {
  constructor(now = new Date(), seed = now.getTime()) {
    this.random = createRandom(`money|${seed}`);
    this.nextId = 1;
    this.banks = BANKS.map((bank) => {
      const profile = createRandom(`bank|${bank.id}`);
      return {
        ...bank,
        depositRate: profile.between(2.45, 4.2),   // paid on term deposits
        lendingRate: profile.between(8.5, 14.5),   // charged to customers
        spread: profile.between(-0.2, 0.45),       // extra cost when borrowing from other banks
      };
    });
    this.byId = new Map(this.banks.map((b) => [b.id, b]));
    this.rateHistory = this.buildRateHistory(now);
    this.startDay(now);
  }

  startDay(now) {
    this.day = dateKey(now);
    this.requests = [];
    this.deals = [];
    this.dealCount = 0;
    this.volume = 0;
    for (const bank of this.banks) Object.assign(bank, { lent: 0, borrowed: 0, deals: 0 });
  }

  // One year of the 7-day interbank rate, ending near the current level.
  buildRateHistory(now) {
    const random = createRandom('timp-history');
    const points = [];
    let rate = BEAC_RATES.interbank7d;
    for (let back = 1; back <= 365; back++) {
      const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - back);
      if (day.getDay() === 0 || day.getDay() === 6) continue;
      points.unshift({ time: dateKey(day), value: rate });
      rate = clamp(rate + random.normal() * 0.06 + (6.2 - rate) * 0.03, 5.2, 7.2);
    }
    return points;
  }

  warmUp(now, hours = 6) {
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const start = Math.max(midnight, now.getTime() - hours * 3600000);
    for (let i = 0; i < 240; i++) this.step(new Date(start + ((now.getTime() - start) * i) / 240));
  }

  step(now) {
    if (dateKey(now) !== this.day) {
      if (this.rateHistory.at(-1).time < this.day) this.rateHistory.push({ time: this.day, value: this.averageRate('7D') });
      this.startDay(now);
    }
    const time = now.getTime();
    this.requests = this.requests.filter((r) => time - r.time < REQUEST_LIFETIME_MS);
    if (this.random.chance(0.6)) this.addRequest(time);
    if (this.random.chance(0.35)) this.fillRequest(time);
    for (const deal of this.deals) if (deal.settlesAt <= time) deal.status = 'Settled';
  }

  // A bank asks for cash (demand) or proposes cash (offer).
  addRequest(time) {
    const random = this.random;
    const bank = random.weighted(this.banks, (b) => b.size);
    const tenor = random.weighted(TENORS, (t) => t.weight);
    const collateral = random.chance(0.35);
    const base = BEAC_RATES.interbank7d + tenor.premium + bank.spread - (collateral ? 0.6 : 0);
    this.requests.unshift({
      id: this.nextId++, time, bank: bank.id, tenor: tenor.id,
      side: random.chance(0.58) ? 'Demand' : 'Offer',
      type: collateral ? 'Repo' : 'Unsecured',
      amount: Math.max(1, Math.round(Math.exp(random.normal() * 0.7) * bank.size)) * 5e8,
      rate: clamp(base + random.normal() * 0.18, BEAC_RATES.tiao, 8.5),
    });
  }

  fillRequest(time) {
    if (!this.requests.length) return;
    const request = this.requests.splice(this.random.int(0, this.requests.length - 1), 1)[0];
    const others = this.banks.filter((b) => b.id !== request.bank);
    const other = this.random.weighted(others, (b) => b.size);
    const lender = request.side === 'Offer' ? this.byId.get(request.bank) : other;
    const borrower = request.side === 'Offer' ? other : this.byId.get(request.bank);
    const deal = {
      ...request, id: this.nextId++, time, lender: lender.id, borrower: borrower.id,
      status: 'Processing', settlesAt: time + this.random.int(8000, 30000),
    };
    this.deals.unshift(deal);
    if (this.deals.length > 200) this.deals.pop();
    this.dealCount++;
    this.volume += deal.amount;
    lender.lent += deal.amount;
    lender.deals++;
    borrower.borrowed += deal.amount;
    borrower.deals++;
  }

  // Volume-weighted unsecured rate for one tenor (the TIMP when the tenor is 7 days).
  averageRate(tenorId) {
    const matching = this.deals.filter((d) => d.tenor === tenorId && d.type === 'Unsecured');
    const total = matching.reduce((s, d) => s + d.amount, 0);
    if (!total) return BEAC_RATES.interbank7d + TENORS.find((t) => t.id === tenorId).premium;
    return matching.reduce((s, d) => s + d.rate * d.amount, 0) / total;
  }

  totals(side) {
    return this.requests.filter((r) => r.side === side).reduce((s, r) => s + r.amount, 0);
  }
}
