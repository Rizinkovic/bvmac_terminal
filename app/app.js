// UI: each view returns HTML; render() redraws the current one after every tick.
'use strict';
const $ = q => document.querySelector(q);
const num = (x, d = 0) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const big = x => x >= 1e9 ? num(x / 1e9, 2) + ' bn' : num(x / 1e6, 1) + ' M';
const price = (s, v) => s.type === 'bond' ? num(v, 2) + '%' : num(v);
const sum = (list, f) => list.reduce((a, x) => a + f(x), 0);
// Official logos: app/logos/<key>.png. Initials show while a file is missing.
const missing = new Set();
const slug = name => name.normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g, '');
const logo = name => {
  const hue = [...name].reduce((a, c) => a + c.charCodeAt(0) * 7, 0) % 360, key = slug(name);
  const img = missing.has(key) ? '' : `<img src="logos/${key}.png" data-key="${key}" alt="">`;
  return `<span class="logo" style="background:hsl(${hue} 55% 38%)">${name.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase()}${img}</span>`;
};
document.addEventListener('error', e => {
  if (!e.target.dataset?.key) return;
  missing.add(e.target.dataset.key);
  e.target.remove();
}, true);
const change = s => {
  const p = (s.today.close / s.prev - 1) * 100;
  return `<span class="${p < 0 ? 'down' : 'up'}">${p >= 0 ? '+' : ''}${num(p, 2)}%</span>`;
};
const card = (title, body, cls = '') => `<section class="card ${cls}"><h2>${title}</h2>${body}</section>`;
const kpi = (label, value, cls = '') => `<section class="card ${cls}"><small>${label}</small><strong>${value}</strong></section>`;
const table = (head, rows) => `<table><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr>${rows.join('')}</table>`;
const row = (cells, go) => `<tr ${go ? `data-go="sec:${go}" tabindex="0"` : ''}>${cells.map(c => `<td>${c}</td>`).join('')}</tr>`;

// Small SVG charts.
const spark = s => {
  const v = s.candles.slice(-30).map(c => c.close), lo = Math.min(...v), d = Math.max(...v) - lo || 1;
  const pts = v.map((x, i) => `${i * 3},${22 - (x - lo) / d * 20}`).join(' ');
  return `<svg width="88" height="24"><polyline fill="none" stroke="${v.at(-1) >= v[0] ? '#0f9d6b' : '#e0453a'}" stroke-width="1.6" points="${pts}"/></svg>`;
};
const donut = parts => {
  const total = sum(parts, p => p[1]) || 1, colors = ['#5b46e8', '#ff6b4a', '#f5b82e', '#0f9d6b', '#d455c8'];
  let start = 25;
  const arcs = parts.map(([, v], i) => {
    const len = v / total * 100, c = `<circle r="15.9" cx="21" cy="21" fill="none" stroke="${colors[i]}" stroke-width="6" stroke-dasharray="${len} ${100 - len}" stroke-dashoffset="${start}"/>`;
    start -= len;
    return c;
  }).join('');
  return `<div class="donut"><svg viewBox="0 0 42 42">${arcs}</svg><div>${parts.map(([n, v], i) =>
    `<p><i style="background:${colors[i]}"></i>${n} <b>${num(v / total * 100, 1)}%</b></p>`).join('')}</div></div>`;
};

let view = 'home', range = 66, mode = 'candle', hover = null;

const board = list => table(['Security', 'Trend', 'Last', 'Change', 'Volume', 'Bid qty', 'Ask qty', 'Buyers', 'Sellers'],
  list.map(s => row([logo(s.id) + `<b>${s.id}</b> <small>${s.name}</small>`, spark(s), price(s, s.today.close), change(s),
    num(s.today.volume), num(s.bid), num(s.ask), s.buyers, s.sellers], s.id)));

const tape = list => table(['Time', 'Security', 'Qty', 'Price', 'Broker'], list.map(t => row(
  [t.time.toLocaleTimeString(), t.id, t.qty, price(SECURITIES.find(s => s.id === t.id), t.price), t.broker], t.id)));

const views = {
  home() {
    const stocks = SECURITIES.filter(s => s.type === 'stock');
    const index = 1102.05 * sum(stocks, s => s.today.close / s.prev) / stocks.length;
    const wanted = [...SECURITIES].sort((a, b) => (b.bid + b.buyers * 10) - (a.bid + a.buyers * 10)).slice(0, 5);
    return `<h1>Market summary</h1><div class="grid k">
      ${kpi('BVMAC All Share', num(index, 2), 'hero')}
      ${kpi('Transactions executed', num(sum(SECURITIES, s => s.trades)))}
      ${kpi('Pending orders', pending)}
      ${kpi('Active buyers', sum(SECURITIES, s => s.buyers))}
      ${kpi('Active sellers', sum(SECURITIES, s => s.sellers))}
      ${kpi('Value traded (FCFA)', big(sum(SECURITIES, s => s.today.volume * unitPrice(s, s.today.close))))}</div>
      <div class="grid three">${card('Most traded shares', donut([...stocks].sort((a, b) => b.today.volume - a.today.volume).slice(0, 5).map(s => [s.id, s.today.volume])))}
      ${card('Broker market share', donut([...BROKERS].sort((a, b) => b.value - a.value).slice(0, 5).map(b => [b.name, b.value])))}
      ${card('Order book balance', donut([['Buyers', sum(SECURITIES, s => s.buyers)], ['Sellers', sum(SECURITIES, s => s.sellers)]]))}</div>
      <div class="grid">${card('Most wanted', board(wanted))}${card('Live trades', tape(TAPE.slice(0, 6)))}</div>`;
  },
  equities: () => `<h1>Equities</h1>${card('Listed shares', board(SECURITIES.filter(s => s.type === 'stock')))}`,
  bonds: () => `<h1>Bonds</h1>${card('Listed debt securities', board(SECURITIES.filter(s => s.type === 'bond')))}`,
  money() {
    const max = Math.max(...BANKS.map(b => b.demand));
    return `<h1>Money market</h1><div class="grid k">
      ${kpi('Average rate', num(sum(BANKS, b => b.rate) / BANKS.length, 2) + '%', 'hero')}
      ${kpi('Liquidity offered', big(sum(BANKS, b => b.offer)))}${kpi('Liquidity demanded', big(sum(BANKS, b => b.demand)))}
      ${kpi('Deals today', sum(BANKS, b => b.deals))}</div>
      ${card('Interbank activity, 18 banks (FCFA)', table(['Bank', 'Offer', 'Demand', 'Demand level', 'Rate', 'Position', 'Deals'],
        BANKS.map(b => row([logo(b.name) + b.name, big(b.offer), big(b.demand), `<div class="bar"><u style="width:${b.demand / max * 100}%"></u></div>`,
          num(b.rate, 2) + '%', b.offer > b.demand ? '<span class="up">Lender</span>' : '<span class="down">Borrower</span>', b.deals]))))}`;
  },
  brokers() {
    const ranked = [...BROKERS].sort((a, b) => b.trades - a.trades);
    return `<h1>Brokers</h1>${card('Ranking by executed transactions', table(['Broker', 'Rank', 'Orders', 'Executed', 'Execution rate', 'Value (FCFA)'],
      ranked.map((b, i) => row([logo(b.name) + b.name, i + 1, b.orders, b.trades, num(Math.min(100, b.trades / b.orders * 100), 1) + '%', big(b.value)]))))}
      <p></p>${card('Latest broker activity', tape(TAPE.slice(0, 10)))}`;
  },
  sec(id) {
    const s = SECURITIES.find(x => x.id === id), t = s.today, year = s.candles.slice(-252);
    const btn = (attr, value, label, on) => `<button data-${attr}="${value}" class="${on ? 'on' : ''}">${label}</button>`;
    const news = [`${s.name}: ${s.type === 'bond' ? 'coupon schedule confirmed' : 'board meeting on quarterly results announced'}`,
      `Order book interest in ${s.id} draws brokers' attention`, `BVMAC session update: ${s.id} within its ±10% price band`];
    return `<h1>${logo(s.id)}${s.name} (${s.id})</h1><div class="grid k">
      ${kpi('Last', price(s, t.close) + ' ' + change(s), 'hero')}${kpi('Open', price(s, t.open))}
      ${kpi('Day range', price(s, t.low) + ' – ' + price(s, t.high))}${kpi('Volume', num(t.volume))}
      ${kpi('52-week high', price(s, Math.max(...year.map(c => c.high))))}${kpi('52-week low', price(s, Math.min(...year.map(c => c.low))))}</div>
      ${card('Price and volume', [[22, '1M'], [66, '3M'], [132, '6M'], [261, '1Y']].map(([n, l]) => btn('range', n, l, n === range)).join(' ') +
        ' ' + btn('mode', 'candle', 'Candles', mode === 'candle') + ' ' + btn('mode', 'line', 'Line', mode === 'line') +
        ` <button data-csv="${s.id}">Export CSV</button><p id="tip">&nbsp;</p><canvas id="chart"></canvas>`)}<p></p>
      <div class="grid two">${card('Recent trades', tape(TAPE.filter(x => x.id === id).slice(0, 8)))}
      ${card('News (simulated)', news.map(n => `<p>${n}</p><br>`).join(''))}</div>`;
  }
};

function drawChart(s) {
  const cv = $('#chart'), W = cv.width = cv.clientWidth, H = cv.height = 340, g = cv.getContext('2d');
  const data = s.candles.slice(-range), step = (W - 70) / data.length;
  const lo = Math.min(...data.map(c => c.low)), hi = Math.max(...data.map(c => c.high));
  const y = v => 10 + (hi - v) / (hi - lo || 1) * 250, maxVol = Math.max(...data.map(c => c.volume), 1);
  g.font = '11px Segoe UI';
  for (let i = 0; i <= 4; i++) {
    const v = lo + (hi - lo) * i / 4;
    g.fillStyle = '#e6e8ee'; g.fillRect(0, y(v), W - 70, 1);
    g.fillStyle = '#6d7385'; g.fillText(price(s, v), W - 62, y(v) + 4);
  }
  g.beginPath();
  data.forEach((c, i) => {
    const x = i * step + step / 2;
    g.fillStyle = c.close >= c.open ? '#0f9d6b' : '#e0453a';
    g.fillRect(x - step * 0.3, H - c.volume / maxVol * 60, step * 0.6, 60);
    if (mode === 'line') return i ? g.lineTo(x, y(c.close)) : g.moveTo(x, y(c.close));
    g.fillRect(x, y(c.high), 1, y(c.low) - y(c.high));
    g.fillRect(x - step * 0.35, y(Math.max(c.open, c.close)), step * 0.7, Math.max(1, Math.abs(y(c.open) - y(c.close))));
  });
  g.strokeStyle = '#5b46e8'; g.lineWidth = 2; g.stroke();
  const showTip = () => {
    if (hover === null) return;
    const i = Math.max(0, Math.min(data.length - 1, Math.floor(hover / step))), c = data[i];
    $('#tip').textContent = `${c.date.toLocaleDateString()}  O ${price(s, c.open)}  H ${price(s, c.high)}  L ${price(s, c.low)}  C ${price(s, c.close)}  Vol ${c.volume}`;
    g.fillStyle = '#0b1020'; g.fillRect(i * step + step / 2, 0, 1, H);
  };
  showTip();
  cv.onmousemove = e => { hover = e.offsetX; drawChart(s); };
  cv.onmouseleave = () => { hover = null; $('#tip').textContent = ' '; drawChart(s); };
}

function exportCsv(id) {
  const rows = SECURITIES.find(s => s.id === id).candles.map(c =>
    [c.date.toLocaleDateString('en-CA'), c.open.toFixed(2), c.high.toFixed(2), c.low.toFixed(2), c.close.toFixed(2), c.volume].join(','));
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['Date,Open,High,Low,Close,Volume\n' + rows.join('\n')], { type: 'text/csv' }));
  a.download = id + '.csv'; a.click(); URL.revokeObjectURL(a.href);
}

function render() {
  const [name, id] = view.split(':');
  $('#nav').innerHTML = [['home', '⌂ Summary'], ['equities', '↗ Equities'], ['bonds', '▤ Bonds'], ['money', '⇄ Money market'], ['brokers', '♟ Brokers']]
    .map(([k, l]) => `<button data-go="${k}" class="${k === name ? 'on' : ''}">${l}</button>`).join('');
  $('#main').innerHTML = views[name](id);
  $('#clock').textContent = new Date().toLocaleString();
  if (name === 'sec') drawChart(SECURITIES.find(s => s.id === id));
}

// One click handler for the whole app.
document.addEventListener('click', e => {
  const el = e.target.closest('[data-go],[data-range],[data-mode],[data-csv]');
  if (!el) return;
  const d = el.dataset;
  if (d.csv) return exportCsv(d.csv);
  if (d.go) { view = d.go; hover = null; scrollTo(0, 0); }
  if (d.range) range = Number(d.range);
  if (d.mode) mode = d.mode;
  render();
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('tr[data-go]')) e.target.click(); });

// Do not redraw while the mouse button is held, so clicks are never lost.
let pressed = false;
addEventListener('pointerdown', () => pressed = true);
addEventListener('pointerup', () => pressed = false);
addEventListener('resize', render);
setInterval(() => { tick(); if (!pressed) render(); }, 2000);
tick(); render();
