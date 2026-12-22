// Yahoo-Finance style indicators calculated from the price history.
import { createRandom } from './random.js';

const mean = (values) => values.reduce((a, b) => a + b, 0) / (values.length || 1);

const returns = (closes) => closes.slice(1).map((c, i) => c / closes[i] - 1);

export function movingAverage(bars, length) {
  let sum = 0;
  const points = [];
  bars.forEach((bar, i) => {
    sum += bar.close;
    if (i >= length) sum -= bars[i - length].close;
    if (i >= length - 1) points.push({ time: bar.time, value: sum / length });
  });
  return points;
}

// How strongly a share moves with the whole market (1 = same as the market).
function beta(market, instrument) {
  const equities = market.instruments.filter((x) => x.type === 'equity' && !x.listed);
  const own = returns(instrument.history.slice(-250).map((b) => b.close));
  if (own.length < 30 || instrument.type !== 'equity') return null;
  const histories = equities.map((x) => returns(x.history.slice(-(own.length + 1)).map((b) => b.close)));
  const index = own.map((_, i) => mean(histories.map((h) => h[i] ?? 0)));
  const ownMean = mean(own);
  const indexMean = mean(index);
  const covariance = mean(own.map((r, i) => (r - ownMean) * (index[i] - indexMean)));
  const variance = mean(index.map((r) => (r - indexMean) ** 2));
  return variance ? covariance / variance : null;
}

export function computeMetrics(market, x) {
  const bars = [...x.history, market.todayBar(x)];
  const year = bars.slice(-252);
  const performance = (sessions) => (bars.length > sessions ? (x.last / bars[bars.length - 1 - sessions].close - 1) * 100 : null);
  const startOfYear = market.day.slice(0, 4);
  const lastYearBar = x.history.findLast((b) => b.time < startOfYear);
  const recent = returns(year.map((b) => b.close));
  const averageReturn = mean(recent);
  const metrics = {
    previousClose: x.previousClose,
    open: x.open ?? x.previousClose,
    dayLow: x.low,
    dayHigh: x.high,
    yearLow: Math.min(...year.map((b) => b.low)),
    yearHigh: Math.max(...year.map((b) => b.high)),
    volume: x.volume,
    averageVolume: Math.round(mean(x.history.slice(-30).map((b) => b.volume))),
    volatility: recent.length > 1 ? Math.sqrt(mean(recent.map((r) => (r - averageReturn) ** 2)) * 252) * 100 : null,
    average20: movingAverage(bars, 20).at(-1)?.value ?? null,
    average50: movingAverage(bars, 50).at(-1)?.value ?? null,
    return1M: performance(21),
    return3M: performance(63),
    returnYtd: lastYearBar ? (x.last / lastYearBar.close - 1) * 100 : null,
    return1Y: performance(252),
  };

  if (x.type === 'equity') {
    const earnings = x.referencePrice / createRandom(`${x.id}|pe`).between(7, 14); // simulated EPS
    Object.assign(metrics, {
      marketCap: x.last * x.shares,
      earningsPerShare: earnings,
      priceEarnings: x.last / earnings,
      dividend: x.dividend,
      dividendYield: x.dividend ? (x.dividend / x.last) * 100 : null,
      beta: beta(market, x),
    });
  } else {
    const yearsLeft = Math.max(0.1, (new Date(x.maturity) - new Date(market.day)) / (365.25 * 86400000));
    Object.assign(metrics, {
      currentYield: (x.coupon / x.last) * 100,
      yieldToMaturity: ((x.coupon + (100 - x.last) / yearsLeft) / ((100 + x.last) / 2)) * 100,
      yearsLeft,
      outstanding: x.outstanding,
    });
  }
  return metrics;
}
