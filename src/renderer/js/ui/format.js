import { t, locale, dateLocale, getLanguage } from '../i18n.js';
// Turning numbers and times into readable text.
export const number = (value, decimals = 0) =>
  value === null || value === undefined ? '—'
    : value.toLocaleString(locale(), { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

// 1 250 000 000 -> "1.25 Bn"
export function compact(value) {
  if (value === null || value === undefined) return '—';
  const units = [[1e12, t(' Tn')], [1e9, t(' Bn')], [1e6, ' M'], [1e3, t(' K')]];
  const [size, suffix] = units.find(([size]) => Math.abs(value) >= size) ?? [1, ''];
  return number(value / size, size === 1 ? 0 : 2) + suffix;
}

export const price = (instrument, value) => number(value, instrument.type === 'bond' ? 2 : 0);
export const percent = (value, decimals = 2) => (value === null ? '—' : `${number(value, decimals)}${t('%')}`);

export function change(value) {
  if (value === null) return '<span class="flat">—</span>';
  const kind = value > 0.004 ? 'up' : value < -0.004 ? 'down' : 'flat';
  const arrow = { up: '▲', down: '▼', flat: '•' }[kind];
  return `<span class="${kind}">${arrow} ${percent(Math.abs(value))}</span>`;
}

export const clock = (time) => new Date(time).toLocaleTimeString(dateLocale());

// '2029-05-27' -> '27/05/2029' in French. English keeps the ISO form.
export const day = (iso) => (getLanguage() === 'fr' ? iso.split('-').reverse().join('/') : iso);
