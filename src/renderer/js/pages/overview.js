import { $, render, escapeHtml } from '../ui/dom.js';
import * as fmt from '../ui/format.js';
import * as ui from '../ui/components.js';
import { createChart, addPriceSeries, localSeconds } from '../ui/charts.js';
import { marketNews } from '../engine/news.js';

export function overview(root, { market, money, indexTicks }) {
  root.innerHTML = `
    <div class="title"><h1>Market Overview</h1><p>Central African Securities Exchange · Douala</p></div>
    <div class="layout">
      <div class="column">
        <div class="stats" id="stats"></div>
        <section class="card"><header><h3>BVMAC All Share Index <span id="index"></span></h3><span class="hint">Live session</span></header><div class="chart short" id="indexChart"></div></section>
        <div class="grid two" id="boards"></div>
        <div id="tape"></div>
      </div>
      <aside class="column" id="side"></aside>
    </div>`;

  const chart = createChart($('#indexChart', root));
  const series = addPriceSeries(chart, 'area', 2);

  function update() {
    const stats = market.stats();
    render($('#stats', root), [
      ui.stat('Transactions ongoing', fmt.number(stats.ongoing), 'awaiting confirmation'),
      ui.stat('Orders pending', fmt.number(stats.pending), 'resting in the order books'),
      ui.stat('Active buyers', fmt.number(stats.buyers), `${fmt.compact(stats.buyQuantity)} securities bid`),
      ui.stat('Active sellers', fmt.number(stats.sellers), `${fmt.compact(stats.sellQuantity)} securities offered`),
      ui.stat('Transactions today', fmt.number(stats.trades), `${fmt.compact(stats.volume)} securities`),
      ui.stat('Value traded', fmt.compact(stats.value), 'FCFA'),
    ].join(''));

    const previous = market.indexValue((x) => x.previousClose);
    render($('#index', root), `<b>${fmt.number(market.indexValue(), 2)}</b> ${fmt.change((market.indexValue() / previous - 1) * 100)}`);
    // Several ticks can fall in the same second; the chart needs one point per second.
    const points = new Map(indexTicks.map((p) => [localSeconds(p.time), p.value]));
    series.setData([...points].sort((a, b) => a[0] - b[0]).map(([time, value]) => ({ time, value })));

    const row = (x, extra) => ({
      href: `#/instrument/${x.id}`,
      cells: [ui.nameCell(ui.instrumentLogo(x, 28), x.short, x.type === 'bond' ? `${x.coupon}% bond` : x.sector),
        fmt.price(x, x.last), fmt.change(market.change(x)), extra],
    });
    const top = (score) => [...market.instruments].sort((a, b) => score(b) - score(a)).slice(0, 6);
    render($('#boards', root),
      ui.card('Most wanted', ui.table(['Security', 'Price', 'Change', 'Bids (FCFA)'],
        top((x) => market.demand(x)).map((x) => row(x, fmt.compact(market.demand(x)))))) +
      ui.card('Most active', ui.table(['Security', 'Price', 'Change', 'Traded (FCFA)'],
        top((x) => x.value).map((x) => row(x, fmt.compact(x.value))))));

    render($('#tape', root), ui.card('Live transactions',
      ui.table(['Time', 'Security', 'Price', 'Qty', 'Value', 'Brokers', 'Status'], ui.tradeRows(market, market.tape.slice(0, 10)))));

    const equities = market.instruments.filter((x) => x.type === 'equity').sort((a, b) => market.change(b) - market.change(a));
    const valueOf = (type) => market.instruments.filter((x) => x.type === type).reduce((s, x) => s + x.value, 0);
    const brokers = [...market.brokers].sort((a, b) => b.trades - a.trades).slice(0, 5);
    render($('#side', root), `
      <section class="card feature"><header><h3>Buyers vs sellers</h3></header>
        ${ui.gauge(stats.buyQuantity, stats.sellQuantity)}
        <div class="split"><div><small>Market cap</small><b>${fmt.compact(equities.reduce((s, x) => s + x.last * x.shares, 0))}</b></div>
        <div><small>Interbank today</small><b>${fmt.compact(money.volume)}</b></div></div></section>
      ${ui.card('Value by asset class', ui.donut([{ label: 'Shares', value: valueOf('equity') }, { label: 'Bonds', value: valueOf('bond') }], fmt.compact(stats.value), 'FCFA'))}
      ${ui.card('Share movers', ui.table(['Share', 'Price', 'Change'], equities.map((x) => ({
        href: `#/instrument/${x.id}`, cells: [ui.nameCell(ui.logo(x.id, 24), x.short, ''), fmt.price(x, x.last), fmt.change(market.change(x))],
      }))))}
      ${ui.card('Top brokers', ui.table(['Broker', 'Trades'], brokers.map((b) => ({
        href: `#/brokers/${b.id}`, cells: [ui.nameCell(ui.logo(b.id, 24), escapeHtml(b.name), ''), fmt.number(b.trades)],
      }))), { extra: '<a href="#/brokers">Ranking</a>' })}
      ${ui.card('Market wire', marketNews(market).map((n) => `<a class="news" href="#/instrument/${n.instrument}"><small>${n.topic} · simulated</small><b>${escapeHtml(n.title)}</b></a>`).join(''))}`);
  }

  return { update, destroy: () => chart.remove() };
}
