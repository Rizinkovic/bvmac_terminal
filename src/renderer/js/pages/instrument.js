// One page per share or bond: chart, order book, statistics, history and news.
import { t, country, getLanguage } from '../i18n.js';
import { $, render, escapeHtml } from '../ui/dom.js';
import * as fmt from '../ui/format.js';
import * as ui from '../ui/components.js';
import { createChart, addPriceSeries, addVolumeSeries, addLineSeries, localSeconds } from '../ui/charts.js';
import { computeMetrics, movingAverage } from '../engine/metrics.js';
import { instrumentNews } from '../engine/news.js';
import { ISSUERS } from '../data/reference.js';
import { placeOrder, quote, saveAccount } from '../engine/account.js';
import { isWithinMarketHours } from '../engine/market.js';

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

export function instrument(root, { market, settings, account }, id) {
  const x = market.byId.get(id);
  if (!x) {
    root.innerHTML = `<p class="empty">${t('Unknown security.')}</p>`;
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
            <div class="tabs small" id="ranges">${Object.keys(RANGES).map((r) => `<button data-range="${r}">${t(r)}</button>`).join('')}</div>
            <div class="tabs small" id="styles"><button data-style="candles">${t('Candles')}</button><button data-style="line">${t('Line')}</button></div>
            <label class="check"><input type="checkbox" id="averages"> ${t('MA')} 20 / 50</label>
          </header>
          <div class="ohlc" id="ohlc"></div>
          <div class="chart" id="chart"></div>
        </section>
        <div id="trades"></div>
        <div id="history"></div>
      </div>
      <aside class="column">
        <section class="card"><header><h3>${t('Demo trading')}</h3><a href="#/portfolio">${t('My portfolio')}</a></header>
          <div class="ohlc" id="deal"></div>
          <div class="trade"><input id="qty" type="number" min="1" step="1" value="1" aria-label="${t('Qty')}"><button class="buy">${t('Buy')}</button><button class="sell">${t('Sell')}</button></div>
          <p class="hint" id="answer"></p></section>
        <div class="column" id="side"></div>
      </aside>
    </div>`;

  let chart = null;
  let series = null;

  function showDeal() {
    render($('#deal', root), `${t('Buy')} ${fmt.price(x, quote(x, 'buy'))} · ${t('Sell')} ${fmt.price(x, quote(x, 'sell'))}<br>${t('Cash')} ${fmt.number(account.cash)} FCFA · ${t('Held')} ${fmt.number(account.positions[x.id]?.quantity ?? 0)}`);
  }
  for (const side of ['buy', 'sell']) {
    $(`.trade .${side}`, root).addEventListener('click', () => {
      const error = settings.followHours && !isWithinMarketHours(new Date())
        ? 'Market closed' : placeOrder(account, market, x, side, Number($('#qty', root).value));
      if (!error) saveAccount(account);
      $('#answer', root).textContent = t(error ?? 'Order executed.');
      showDeal();
    });
  }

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
    const text = !bar ? t('Move the pointer over the chart to read values')
      : bar.open === undefined ? `${t('Price')} ${fmt.price(x, bar.value)} · ${t('Volume')} ${fmt.number(volume?.value ?? 0)}`
        : `${t('O')} ${fmt.price(x, bar.open)}  H ${fmt.price(x, bar.high)}  ${t('L')} ${fmt.price(x, bar.low)}  C ${fmt.price(x, bar.close)} · ${t('Volume')} ${fmt.number(volume?.value ?? 0)}`;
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
    showDeal();
    const m = computeMetrics(market, x);
    setChartData();
    render($('#quote', root), `<strong>${fmt.price(x, x.last)}</strong> <span>${isBond ? t('% of nominal') : 'FCFA'}</span><div>${fmt.change(market.change(x))} ${t('today')}</div>`);
    render($('#stats', root), [
      ui.stat(t('Volume today'), fmt.number(x.volume), `${t('avg.')} ${fmt.number(m.averageVolume)}`),
      ui.stat(t('Value traded'), fmt.compact(x.value), 'FCFA'),
      ui.stat(t('Transactions'), fmt.number(x.tradeCount)),
      ui.stat(t('Buy orders'), fmt.number(x.bids.length), `${fmt.number(x.bids.reduce((s, o) => s + o.quantity, 0))} ${t('securities')}`),
      ui.stat(t('Sell orders'), fmt.number(x.asks.length), `${fmt.number(x.asks.reduce((s, o) => s + o.quantity, 0))} ${t('securities')}`),
    ].join(''));

    const levels = (orders) => orders.slice(0, 6).map((o) => ({ cells: [o.broker, fmt.number(o.quantity), fmt.price(x, o.price)] }));
    const common = [
      ['Previous close', fmt.price(x, m.previousClose)], [t('Open'), fmt.price(x, m.open)],
      ["Day's range", `${fmt.price(x, m.dayLow)} – ${fmt.price(x, m.dayHigh)}`],
      ['52-week range', `${fmt.price(x, m.yearLow)} – ${fmt.price(x, m.yearHigh)}`],
      ['Volatility (1Y)', fmt.percent(m.volatility)], ['20-day average', fmt.price(x, m.average20)], ['50-day average', fmt.price(x, m.average50)],
    ];
    const specific = isBond
      ? [['Coupon', fmt.percent(x.coupon)], ['Current yield', fmt.percent(m.currentYield)], ['Yield to maturity', fmt.percent(m.yieldToMaturity)],
        ['Maturity', fmt.day(x.maturity)], ['Years left', fmt.number(m.yearsLeft, 1)], ['Outstanding', `${fmt.compact(m.outstanding)} FCFA`]]
      : [['Market cap', `${fmt.compact(m.marketCap)} FCFA`], ['Shares', fmt.number(x.shares)], ['P/E ratio (sim.)', fmt.number(m.priceEarnings, 2)],
        ['EPS (sim.)', fmt.number(m.earningsPerShare)], ['Dividend', m.dividend ? `${fmt.number(m.dividend)} FCFA` : '—'],
        ['Dividend yield', fmt.percent(m.dividendYield)], ['Beta', fmt.number(m.beta, 2)], ['Country', country(x.country)]];
    const performance = [['1 month', m.return1M], ['3 months', m.return3M], ['Year to date', m.returnYtd], ['1 year', m.return1Y]];
    const facts = (list) => `<dl>${list.map(([k, v]) => `<div><dt>${t(k)}</dt><dd>${v}</dd></div>`).join('')}</dl>`;

    render($('#side', root),
      ui.card(t('Order book'), `<h4 class="down">${t('Sellers')}</h4>${ui.table([t('Broker'), t('Qty'), t('Ask')], levels(x.asks), t('No sell orders'))}
        <h4 class="up">${t('Buyers')}</h4>${ui.table([t('Broker'), t('Qty'), t('Bid')], levels(x.bids), t('No buy orders'))}`) +
      ui.card(t('Key statistics'), facts([...common, ...specific])) +
      ui.card(t('Performance'), facts(performance.map(([k, v]) => [k, fmt.change(v)]))) +
      ui.card(t('News'), instrumentNews(market, x).map((n) =>
        `<article class="news"><small>${n.topic} · ${t('simulated')}</small><b>${escapeHtml(n.title)}</b><p>${escapeHtml(n.body)}</p></article>`).join('')));

    render($('#trades', root), ui.card(t('Transactions on this security'),
      ui.table([t('Time'), t('Price'), t('Qty'), t('Value'), t('Brokers'), t('Status')], ui.tradeRows(market, x.trades.slice(-8).reverse(), false), t('No transaction yet today'))));

    render($('#history', root), ui.card(t('Historical data'), ui.table([t('Date'), t('Open'), t('High'), t('Low'), t('Close'), t('Volume')],
      x.history.slice(-15).reverse().map((b) => ({ cells: [fmt.day(b.time), ...['open', 'high', 'low', 'close'].map((k) => fmt.price(x, b[k])), fmt.number(b.volume)] }))),
    { extra: '<button class="button" id="export">' + t('Export CSV') + '</button>' }));
  }

  function exportCsv() {
    const fr = getLanguage() === 'fr'; // French Excel expects ';' and decimal commas
    const separator = fr ? ';' : ',';
    const cell = (v) => (fr ? String(v).replace('.', ',') : v);
    const lines = [[t('Date'), t('Open'), t('High'), t('Low'), t('Close'), t('Volume')].map((h) => t(h)).join(separator),
      ...x.history.map((b) => [fmt.day(b.time), ...[b.open, b.high, b.low, b.close, b.volume].map(cell)].join(separator))];
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([(fr ? '\uFEFF' : '') + lines.join('\r\n')], { type: 'text/csv' }));
    link.download = `${x.id}-${fr ? 'historique-simule' : 'history-simulated'}.csv`;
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
