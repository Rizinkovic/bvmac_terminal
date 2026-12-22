// One page per share or bond: chart, order book, statistics, history and news.
import { $, render, escapeHtml } from '../ui/dom.js';
import * as fmt from '../ui/format.js';
import * as ui from '../ui/components.js';
import { createChart, addPriceSeries, addVolumeSeries, addLineSeries, localSeconds } from '../ui/charts.js';
import { computeMetrics, movingAverage } from '../engine/metrics.js';
import { instrumentNews } from '../engine/news.js';
import { ISSUERS } from '../data/reference.js';

// sessions = number of daily bars shown; 0 = today's trades
const RANGES = { '1D': 0, '1W': 5, '1M': 21, '6M': 126, '1Y': 252, '5Y': 1300 };
const AVERAGES = [{ length: 20, color: '#ffb547' }, { length: 50, color: '#4aa8ff' }];

// Groups today's trades into 5-minute candles.
function intradayBars(x) {
  const bars = new Map();
  for (const trade of x.trades) {
    const time = localSeconds(Math.floor(trade.time / 300000) * 300000);
    const bar = bars.get(time);
    if (!bar) bars.set(time, { time, open: trade.price, high: trade.price, low: trade.price, close: trade.price, volume: trade.quantity });
    else {
      bar.high = Math.max(bar.high, trade.price);
      bar.low = Math.min(bar.low, trade.price);
      bar.close = trade.price;
      bar.volume += trade.quantity;
    }
  }
  return [...bars.values()].sort((a, b) => a.time - b.time);
}

export function instrument(root, { market, settings }, id) {
  const x = market.byId.get(id);
  if (!x) {
    root.innerHTML = '<p class="empty">Unknown security.</p>';
    return { update() {} };
  }
  const isBond = x.type === 'bond';
  const issuer = isBond ? ISSUERS.find((i) => i[0] === x.issuer)[1] : null;

  root.innerHTML = `
    <div class="title row">${ui.instrumentLogo(x, 56)}<div><h1>${x.short}</h1><p>${x.name}${issuer ? ` · ${issuer}` : ''} · ${x.isin}</p></div><div class="quote" id="quote"></div></div>
    <div class="layout">
      <div class="column">
        <div class="stats" id="stats"></div>
        <section class="card">
          <header>
            <div class="tabs small" id="ranges">${Object.keys(RANGES).map((r) => `<button data-range="${r}">${r}</button>`).join('')}</div>
            <div class="tabs small" id="styles"><button data-style="candles">Candles</button><button data-style="line">Line</button></div>
            <label class="check"><input type="checkbox" id="averages"> MA 20 / 50</label>
          </header>
          <div class="ohlc" id="ohlc"></div>
          <div class="chart" id="chart"></div>
        </section>
        <div id="trades"></div>
        <div id="history"></div>
      </div>
      <aside class="column" id="side"></aside>
    </div>`;

  let chart = null;
  let series = null;

  // Rebuilds the chart when the range or style changes.
  function buildChart() {
    chart?.remove();
    chart = createChart($('#chart', root));
    series = { price: addPriceSeries(chart, settings.style, isBond ? 2 : 0), volume: addVolumeSeries(chart), averages: [] };
    if (settings.averages && settings.range !== '1D') series.averages = AVERAGES.map((a) => addLineSeries(chart, a.color));
    chart.subscribeCrosshairMove((event) => showBar(event.seriesData?.get(series.price), event.seriesData?.get(series.volume)));
    for (const b of $('#ranges', root).children) b.classList.toggle('on', b.dataset.range === settings.range);
    for (const b of $('#styles', root).children) b.classList.toggle('on', b.dataset.style === settings.style);
    $('#averages', root).checked = settings.averages;
    setChartData();
    chart.timeScale().fitContent();
  }

  function showBar(bar, volume) {
    const text = !bar ? 'Move the pointer over the chart to read values'
      : bar.open === undefined ? `Price ${fmt.price(x, bar.value)} · Volume ${fmt.number(volume?.value ?? 0)}`
        : `O ${fmt.price(x, bar.open)}  H ${fmt.price(x, bar.high)}  L ${fmt.price(x, bar.low)}  C ${fmt.price(x, bar.close)} · Volume ${fmt.number(volume?.value ?? 0)}`;
    $('#ohlc', root).textContent = text;
  }

  function setChartData() {
    const daily = [...x.history, market.todayBar(x)].filter((b, i, all) => i === 0 || b.time > all[i - 1].time);
    const sessions = RANGES[settings.range];
    const bars = sessions ? daily.slice(-sessions) : intradayBars(x);
    series.price.setData(settings.style === 'candles' ? bars : bars.map((b) => ({ time: b.time, value: b.close })));
    series.volume.setData(bars.map((b) => ({ time: b.time, value: b.volume, color: b.close >= b.open ? '#22b57355' : '#f0506e55' })));
    series.averages.forEach((line, i) => {
      line.setData(movingAverage(daily, AVERAGES[i].length).filter((p) => p.time >= bars[0].time));
    });
  }

  function update() {
    const m = computeMetrics(market, x);
    setChartData();
    render($('#quote', root), `<strong>${fmt.price(x, x.last)}</strong> <span>${isBond ? '% of nominal' : 'FCFA'}</span><div>${fmt.change(market.change(x))} today</div>`);
    render($('#stats', root), [
      ui.stat('Volume today', fmt.number(x.volume), `avg. ${fmt.number(m.averageVolume)}`),
      ui.stat('Value traded', fmt.compact(x.value), 'FCFA'),
      ui.stat('Transactions', fmt.number(x.tradeCount)),
      ui.stat('Buy orders', fmt.number(x.bids.length), `${fmt.number(x.bids.reduce((s, o) => s + o.quantity, 0))} securities`),
      ui.stat('Sell orders', fmt.number(x.asks.length), `${fmt.number(x.asks.reduce((s, o) => s + o.quantity, 0))} securities`),
    ].join(''));

    const levels = (orders) => orders.slice(0, 6).map((o) => ({ cells: [o.broker, fmt.number(o.quantity), fmt.price(x, o.price)] }));
    const common = [
      ['Previous close', fmt.price(x, m.previousClose)], ['Open', fmt.price(x, m.open)],
      ["Day's range", `${fmt.price(x, m.dayLow)} – ${fmt.price(x, m.dayHigh)}`],
      ['52-week range', `${fmt.price(x, m.yearLow)} – ${fmt.price(x, m.yearHigh)}`],
      ['Volatility (1Y)', fmt.percent(m.volatility)], ['20-day average', fmt.price(x, m.average20)], ['50-day average', fmt.price(x, m.average50)],
    ];
    const specific = isBond
      ? [['Coupon', fmt.percent(x.coupon)], ['Current yield', fmt.percent(m.currentYield)], ['Yield to maturity', fmt.percent(m.yieldToMaturity)],
        ['Maturity', x.maturity], ['Years left', fmt.number(m.yearsLeft, 1)], ['Outstanding', `${fmt.compact(m.outstanding)} FCFA`]]
      : [['Market cap', `${fmt.compact(m.marketCap)} FCFA`], ['Shares', fmt.number(x.shares)], ['P/E ratio (sim.)', fmt.number(m.priceEarnings, 2)],
        ['EPS (sim.)', fmt.number(m.earningsPerShare)], ['Dividend', m.dividend ? `${fmt.number(m.dividend)} FCFA` : '—'],
        ['Dividend yield', fmt.percent(m.dividendYield)], ['Beta', fmt.number(m.beta, 2)], ['Country', x.country]];
    const performance = [['1 month', m.return1M], ['3 months', m.return3M], ['Year to date', m.returnYtd], ['1 year', m.return1Y]];
    const facts = (list) => `<dl>${list.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;

    render($('#side', root),
      ui.card('Order book', `<h4 class="down">Sellers</h4>${ui.table(['Broker', 'Qty', 'Ask'], levels(x.asks), 'No sell orders')}
        <h4 class="up">Buyers</h4>${ui.table(['Broker', 'Qty', 'Bid'], levels(x.bids), 'No buy orders')}`) +
      ui.card('Key statistics', facts([...common, ...specific])) +
      ui.card('Performance', facts(performance.map(([k, v]) => [k, fmt.change(v)]))) +
      ui.card('News', instrumentNews(market, x).map((n) =>
        `<article class="news"><small>${n.topic} · simulated</small><b>${escapeHtml(n.title)}</b><p>${escapeHtml(n.body)}</p></article>`).join('')));

    render($('#trades', root), ui.card('Transactions on this security',
      ui.table(['Time', 'Price', 'Qty', 'Value', 'Brokers', 'Status'], ui.tradeRows(market, x.trades.slice(-8).reverse(), false), 'No transaction yet today')));

    render($('#history', root), ui.card('Historical data', ui.table(['Date', 'Open', 'High', 'Low', 'Close', 'Volume'],
      x.history.slice(-15).reverse().map((b) => ({ cells: [b.time, ...['open', 'high', 'low', 'close'].map((k) => fmt.price(x, b[k])), fmt.number(b.volume)] }))),
    { extra: '<button class="button" id="export">Export CSV</button>' }));
  }

  function exportCsv() {
    const lines = ['Date,Open,High,Low,Close,Volume',
      ...x.history.map((b) => [b.time, b.open, b.high, b.low, b.close, b.volume].join(','))];
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/csv' }));
    link.download = `${x.id}-history-simulated.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  const onClick = (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.id === 'export') return exportCsv();
    if (button.dataset.range) settings.range = button.dataset.range;
    else if (button.dataset.style) settings.style = button.dataset.style;
    else return;
    buildChart();
  };
  const onChange = (event) => {
    if (event.target.id !== 'averages') return;
    settings.averages = event.target.checked;
    buildChart();
  };
  root.addEventListener('click', onClick);
  root.addEventListener('change', onChange);

  buildChart();
  showBar();

  return {
    update,
    destroy() {
      root.removeEventListener('click', onClick);
      root.removeEventListener('change', onChange);
      chart.remove();
    },
  };
}
