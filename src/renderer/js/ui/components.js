// Small reusable pieces of screen.
import { t } from '../i18n.js';
import { LOGOS } from '../../logos/manifest.js';
import { EQUITIES, ISSUERS, BANKS, BROKERS } from '../data/reference.js';
import * as fmt from './format.js';

// Shows the organisation logo bundled in /logos, or a coloured initials badge if there is none.
export function logo(id, size = 34) {
  const style = `width:${size}px;height:${size}px`;
  if (LOGOS[id]) return `<img class="logo" style="${style}" src="logos/${LOGOS[id]}" alt="">`;
  const known = [...EQUITIES, ...BANKS, ...BROKERS].find((x) => x.id === id);
  const label = (known?.short ?? known?.name ?? ISSUERS.find((i) => i[0] === id)?.[0] ?? id)
    .replace(/[^\p{L}\p{N} ]/gu, ' ').trim();
  const words = label.split(/\s+/);
  const initials = (words.length > 1 ? words[0][0] + words[1][0] : label.slice(0, 2)).toUpperCase();
  const hue = [...id].reduce((sum, c) => sum * 31 + c.charCodeAt(0), 7) % 360;
  return `<span class="logo mono" style="${style};--hue:${hue};font-size:${size * 0.36}px">${initials}</span>`;
}

export const instrumentLogo = (x, size) => logo(x.type === 'bond' ? x.issuer : x.id, size);

export const card = (title, body, { extra = '', className = '' } = {}) =>
  `<section class="card ${className}"><header><h3>${title}</h3>${extra}</header>${body}</section>`;

export const stat = (label, value, note = '') =>
  `<div class="stat"><span>${label}</span><strong>${value}</strong><small>${note}</small></div>`;

// headers: list of titles. rows: [{ href, cells: [] }]
export function table(headers, rows, empty = t('Nothing to show yet')) {
  if (!rows.length) return `<p class="empty">${empty}</p>`;
  const body = rows.map((row) =>
    `<tr ${row.href ? `data-href="${row.href}" tabindex="0"` : ''}>${row.cells.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('');
  return `<div class="table-wrap"><table><thead><tr>${headers.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>`;
}

export const nameCell = (icon, title, subtitle) =>
  `<div class="name">${icon}<div><b>${title}</b><small>${subtitle}</small></div></div>`;

export const badge = (text) => `<span class="badge ${text.toLowerCase()}">${t(text)}</span>`;

export function tradeRows(market, trades, showInstrument = true) {
  return trades.map((trade) => {
    const x = market.byId.get(trade.instrument);
    const cells = [fmt.clock(trade.time)];
    if (showInstrument) cells.push(nameCell(instrumentLogo(x, 24), x.short, x.type === 'bond' ? t('Bond') : t('Share')));
    cells.push(fmt.price(x, trade.price), fmt.number(trade.quantity), fmt.compact(trade.value), `${trade.buyBroker} → ${trade.sellBroker}`, badge(trade.status));
    return { href: showInstrument ? `#/instrument/${x.id}` : null, cells };
  });
}

export function sparkline(values, width = 90, height = 28) {
  const min = Math.min(...values);
  const span = Math.max(...values) - min || 1;
  const points = values.map((v, i) =>
    `${((i / (values.length - 1 || 1)) * width).toFixed(1)},${(height - 2 - ((v - min) / span) * (height - 4)).toFixed(1)}`);
  const kind = values.at(-1) >= values[0] ? 'up' : 'down';
  return `<svg class="spark ${kind}" width="${width}" height="${height}"><polyline points="${points.join(' ')}"/></svg>`;
}

const PALETTE = ['#7b4dff', '#ff5c8a', '#ffb547', '#22c3a6', '#4aa8ff', '#c46bf2', '#9aa0ae'];

// parts: [{ label, value }]
export function donut(parts, centre, caption) {
  const total = parts.reduce((s, p) => s + p.value, 0) || 1;
  let offset = 25;
  const rings = parts.map((p, i) => {
    const share = (p.value / total) * 100;
    const ring = `<circle r="15.915" cx="21" cy="21" stroke="${PALETTE[i % PALETTE.length]}" stroke-dasharray="${share} ${100 - share}" stroke-dashoffset="${offset}"/>`;
    offset -= share;
    return ring;
  }).join('');
  const legend = parts.map((p, i) =>
    `<li><i style="background:${PALETTE[i % PALETTE.length]}"></i>${p.label}<b>${fmt.percent((p.value / total) * 100, 1)}</b></li>`).join('');
  return `<div class="donut"><div class="ring"><svg viewBox="0 0 42 42">${rings}</svg><div><strong>${centre}</strong><small>${caption}</small></div></div><ul>${legend}</ul></div>`;
}

// Half-circle gauge comparing buyers with sellers.
export function gauge(buy, sell) {
  const share = buy + sell ? (buy / (buy + sell)) * 100 : 50;
  return `<div class="gauge"><svg viewBox="0 0 120 68">
    <path class="track" d="M10 62 A50 50 0 0 1 110 62" pathLength="100"/>
    <path class="fill" d="M10 62 A50 50 0 0 1 110 62" pathLength="100" stroke-dasharray="${share} 100"/></svg>
    <strong>${fmt.percent(share, 0)}</strong><small>${t('buy pressure')}</small></div>`;
}
