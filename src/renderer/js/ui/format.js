// Turning numbers and times into readable text.
export const number = (value, decimals = 0) =>
  value === null || value === undefined ? '—'
    : value.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

// 1 250 000 000 -> "1.25 Bn"
export function compact(value) {
  if (value === null || value === undefined) return '—';
  const units = [[1e12, ' Tn'], [1e9, ' Bn'], [1e6, ' M'], [1e3, ' K']];
  const [size, suffix] = units.find(([size]) => Math.abs(value) >= size) ?? [1, ''];
  return number(value / size, size === 1 ? 0 : 2) + suffix;
}

export const price = (instrument, value) => number(value, instrument.type === 'bond' ? 2 : 0);
export const percent = (value, decimals = 2) => (value === null ? '—' : `${number(value, decimals)}%`);

export function change(value) {
  if (value === null) return '<span class="flat">—</span>';
  const kind = value > 0.004 ? 'up' : value < -0.004 ? 'down' : 'flat';
  const arrow = { up: '▲', down: '▼', flat: '•' }[kind];
  return `<span class="${kind}">${arrow} ${Math.abs(value).toFixed(2)}%</span>`;
}

export const clock = (time) => new Date(time).toLocaleTimeString('en-GB');
