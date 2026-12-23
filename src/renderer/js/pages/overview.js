import { t, sector, locale } from '../i18n.js';
import { $, render, escapeHtml } from '../ui/dom.js';
import * as fmt from '../ui/format.js';
import * as ui from '../ui/components.js';
import { createChart, addPriceSeries, localSeconds } from '../ui/charts.js';
import { marketNews } from '../engine/news.js';

// One candle per session, weighted like the index. Today's candle follows the live index.
function indexCandles(market, ticks) {
  const shares = market.instruments.filter((x) => x.type === 'equity');
  const days = [...new Set(shares.flatMap((x) => x.history.slice(-250).map((b) => b.time)))].sort().slice(-250);
  const next = shares.map(() => 0);
  const latest = shares.map((x) => x.history[0]);
  const bars = days.map((time) => {
    shares.forEach((x, i) => {
      while (x.history[next[i]]?.time <= time) latest[i] = x.history[next[i]++];
    });
    const at = (key) => market.indexValue((x) => {
      const bar = latest[shares.indexOf(x)];
      return bar.time === time ? bar[key] : bar.close;
    });
    return { time, open: at('open'), high: at('high'), low: at('low'), close: at('close') };
  });
  const open = market.indexValue((x) => x.open ?? x.previousClose);
  const values = [open, market.indexValue(), ...ticks.map((p) => p.value)];
  if (market.day > days.at(-1)) {
    bars.push({ time: market.day, open, high: Math.max(...values), low: Math.min(...values), close: market.indexValue() });
  }
  return bars;
}

export function overview(root, { market, money, indexTicks, settings }) {
  root.innerHTML = `
    <div class="title"><h1>${t('Market Overview')}</h1><p>${t('Central African Securities Exchange · Douala')}</p></div>
    <div class="layout">
      <div class="column">
        <div class="stats" id="stats"></div>
        <section class="card"><header><h3>${t('BVMAC All Share Index')} <span id="index"></span></h3><div class="tabs small" id="indexStyle"><button data-v="line">${t('Line')}</button><button data-v="candles">${t('Candles')}</button></div></header><div class="chart short" id="indexChart"></div></section>
        <div class="grid two" id="boards"></div>
        <div id="tape"></div>
      </div>
      <aside class="column" id="side"></aside>
    </div>`;

  let chart = null;
  let series = null;
  let history = [];
  function buildChart() {
    chart?.remove();
    chart = createChart($('#indexChart', root));
    series = addPriceSeries(chart, settings.indexStyle === 'candles' ? 'candles' : 'line', 2);
    for (const b of $('#indexStyle', root).children) b.classList.toggle('on', b.dataset.v === (settings.indexStyle ?? 'line'));
  }
  // Line = today, live. Candles = daily sessions.
  function drawIndex() {
    if (settings.indexStyle === 'candles') {
      series.setData(indexCandles(market, indexTicks));
    } else {
      // Several ticks can fall in the same second; the chart needs one point per second.
      const points = new Map(indexTicks.map((p) => [localSeconds(p.time), p.value]));
      series.setData([...points].sort((a, b) => a[0] - b[0]).map(([time, value]) => ({ time, value })));
    }
  }
  buildChart();
  $('#indexStyle', root).addEventListener('click', (event) => {
    if (!event.target.dataset.v) return;
    settings.indexStyle = event.target.dataset.v;
    buildChart();
    drawIndex();
    chart.timeScale().fitContent();
    try { localStorage.setItem('settings', JSON.stringify(settings)); } catch { /* optional */ }
  });

  function update() {
    const stats = market.stats();
    render($('#stats', root), [
      ui.stat(t('Transactions ongoing'), fmt.number(stats.ongoing), t('awaiting confirmation')),
      ui.stat(t('Orders pending'), fmt.number(stats.pending), t('resting in the order books')),
      ui.stat(t('Active buyers'), fmt.number(stats.buyers), `${fmt.compact(stats.buyQuantity)} ${t('securities bid')}`),
      ui.stat(t('Active sellers'), fmt.number(stats.sellers), `${fmt.compact(stats.sellQuantity)} ${t('securities offered')}`),
      ui.stat(t('Transactions today'), fmt.number(stats.trades), `${fmt.compact(stats.volume)} ${t('securities')}`),
      ui.stat(t('Value traded'), fmt.compact(stats.value), 'FCFA'),
    ].join(''));

    const previous = market.indexValue((x) => x.previousClose);
    render($('#index', root), `<b>${fmt.number(market.indexValue(), 2)}</b> ${fmt.change((market.indexValue() / previous - 1) * 100)}`);
    drawIndex();

    const row = (x, extra) => ({
      href: `#/instrument/${x.id}`,
      cells: [ui.nameCell(ui.instrumentLogo(x, 28), x.short, x.type === 'bond' ? t('{rate} bond', { rate: x.coupon.toLocaleString(locale()) + t('%') }) : sector(x.sector)),
        fmt.price(x, x.last), fmt.change(market.change(x)), extra],
    });
    const top = (score) => [...market.instruments].sort((a, b) => score(b) - score(a)).slice(0, 6);
    render($('#boards', root),
      ui.card(t('Most wanted'), ui.table([t('Security'), t('Price'), t('Change'), t('Bids (FCFA)')],
        top((x) => market.demand(x)).map((x) => row(x, fmt.compact(market.demand(x)))))) +
      ui.card(t('Most active'), ui.table([t('Security'), t('Price'), t('Change'), t('Traded (FCFA)')],
        top((x) => x.value).map((x) => row(x, fmt.compact(x.value))))));

    render($('#tape', root), ui.card(t('Live transactions'),
      ui.table([t('Time'), t('Security'), t('Price'), t('Qty'), t('Value'), t('Brokers'), t('Status')], ui.tradeRows(market, market.tape.slice(0, 10)))));

    const equities = market.instruments.filter((x) => x.type === 'equity').sort((a, b) => market.change(b) - market.change(a));
    const valueOf = (type) => market.instruments.filter((x) => x.type === type).reduce((s, x) => s + x.value, 0);
    const brokers = [...market.brokers].sort((a, b) => b.trades - a.trades).slice(0, 5);
    render($('#side', root), `
      <section class="card feature"><header><h3>${t('Buyers vs sellers')}</h3></header>
        ${ui.gauge(stats.buyQuantity, stats.sellQuantity)}
        <div class="split"><div><small>${t('Market cap')}</small><b>${fmt.compact(equities.reduce((s, x) => s + x.last * x.shares, 0))}</b></div>
        <div><small>${t('Interbank today')}</small><b>${fmt.compact(money.volume)}</b></div></div></section>
      ${ui.card(t('Value by asset class'), ui.donut([{ label: t('Shares'), value: valueOf('equity') }, { label: t('Bonds'), value: valueOf('bond') }], fmt.compact(stats.value), 'FCFA'))}
      ${ui.card(t('Share movers'), ui.table([t('Share'), t('Price'), t('Change')], equities.map((x) => ({
        href: `#/instrument/${x.id}`, cells: [ui.nameCell(ui.logo(x.id, 24), x.short, ''), fmt.price(x, x.last), fmt.change(market.change(x))],
      }))))}
      ${ui.card(t('Top brokers'), ui.table([t('Broker'), t('Trades')], brokers.map((b) => ({
        href: `#/brokers/${b.id}`, cells: [ui.nameCell(ui.logo(b.id, 24), escapeHtml(b.name), ''), fmt.number(b.trades)],
      }))), { extra: '<a href="#/brokers">' + t('Ranking') + '</a>' })}
      ${ui.card(t('Market wire'), marketNews(market).map((n) => `<a class="news" href="#/instrument/${n.instrument}"><small>${n.topic} · ${t('simulated')}</small><b>${escapeHtml(n.title)}</b></a>`).join(''))}`);
  }

  return { update, destroy: () => chart.remove() };
}
