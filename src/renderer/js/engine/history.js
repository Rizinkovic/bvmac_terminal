// Builds simulated daily price history (open, high, low, close, volume) for one instrument.
import { createRandom } from './random.js';
import { REFERENCE_DATE } from '../data/reference.js';

const HISTORY_YEARS = 5;

export const dateKey = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

const parseDay = (key) => new Date(`${key}T12:00:00`);

// Every weekday from the first day up to (not including) today.
function tradingDays(firstDay, today) {
  const days = [];
  for (const day = parseDay(firstDay); dateKey(day) < dateKey(today); day.setDate(day.getDate() + 1)) {
    if (day.getDay() !== 0 && day.getDay() !== 6) days.push(dateKey(day));
  }
  return days;
}

export const roundToTick = (value, tick) => Number((Math.round(value / tick) * tick).toFixed(4));

export function buildHistory(instrument, today) {
  const isBond = instrument.type === 'bond';
  const tick = instrument.tick;
  const defaultStart = dateKey(new Date(today.getFullYear() - HISTORY_YEARS, today.getMonth(), today.getDate()));
  let firstDay = instrument.listed ?? defaultStart;
  // If the computer clock is set before a listing date, still show a few weeks of data.
  if (firstDay >= dateKey(today)) firstDay = dateKey(new Date(today.getTime() - 30 * 86400000));

  const days = tradingDays(firstDay, today);
  const dayRandom = (day) => createRandom(`${instrument.id}|${day}`);
  const dailyMove = (random) => {
    if (random.chance(isBond ? 0.85 : 0.55)) return 0; // the BVMAC often closes unchanged
    return random.normal() * (isBond ? 0.002 : 0.014) + (isBond ? 0 : 0.0004);
  };

  // Anchor the series on the real reference price, then walk backwards and forwards from it.
  let anchor = days.findIndex((day) => day >= REFERENCE_DATE);
  if (anchor < 0) anchor = days.length - 1;
  const closes = new Array(days.length);
  closes[anchor] = instrument.referencePrice;
  for (let i = anchor - 1; i >= 0; i--) closes[i] = closes[i + 1] / (1 + dailyMove(dayRandom(days[i + 1])));
  for (let i = anchor + 1; i < days.length; i++) closes[i] = closes[i - 1] * (1 + dailyMove(dayRandom(days[i])));

  return days.map((day, i) => {
    const random = createRandom(`${instrument.id}|bar|${day}`);
    const close = roundToTick(closes[i], tick);
    const open = i === 0 ? close : roundToTick(closes[i - 1], tick);
    const wick = () => (isBond ? 0.001 : 0.008) * random.next() * close;
    return {
      time: day,
      open,
      high: roundToTick(Math.max(open, close) + wick(), tick),
      low: roundToTick(Math.min(open, close) - wick(), tick),
      close,
      volume: Math.round(instrument.averageVolume * Math.exp(random.normal() * 0.8) * 0.75),
    };
  });
}
