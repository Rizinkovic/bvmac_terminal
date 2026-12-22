import { $, render } from '../ui/dom.js';
import * as fmt from '../ui/format.js';
import * as ui from '../ui/components.js';
import { createChart, addPriceSeries } from '../ui/charts.js';
import { TENORS } from '../engine/moneyMarket.js';
import { BEAC_RATES } from '../data/reference.js';

export function moneyMarket(root, { money }, bankId) {
  const selected = money.byId.get(bankId) ?? null;
  root.innerHTML = `
    <div class="title ${selected ? 'row' : ''}">${selected ? ui.logo(selected.id, 56) : ''}<div>
      <h1>${selected ? selected.name : 'Money Market'}</h1>
      <p>${selected ? '<a href="#/money">← All banks</a>' : 'Interbank activity of the 18 commercial banks of Cameroon'}</p></div></div>
    <div class="stats" id="stats"></div>
    <div class="grid chart-row">
      <section class="card"><header><h3>7-day interbank rate (TIMP), one year</h3><span class="hint">simulated</span></header><div class="chart short" id="rateChart"></div></section>
      <div id="corridor"></div>
    </div>
    <div id="banks"></div>
    <div class="grid two" id="books"></div>
    <div id="deals"></div>`;

  const chart = createChart($('#rateChart', root));
  addPriceSeries(chart, 'line', 2).setData(money.rateHistory);
  chart.timeScale().fitContent();

  const bankName = (id) => ui.nameCell(ui.logo(id, 24), money.byId.get(id).short, '');
  const concerns = (item) => !selected || [item.bank, item.lender, item.borrower].includes(selected.id);

  function update() {
    const stats = selected
      ? [ui.stat('Deposit rate', fmt.percent(selected.depositRate), 'term deposits'),
        ui.stat('Lending rate', fmt.percent(selected.lendingRate), 'customer loans'),
        ui.stat('Lent today', fmt.compact(selected.lent), 'FCFA'),
        ui.stat('Borrowed today', fmt.compact(selected.borrowed), 'FCFA'),
        ui.stat('Deals today', fmt.number(selected.deals))]
      : [ui.stat('TIMP 7 days', fmt.percent(money.averageRate('7D')), 'weighted, today'),
        ui.stat('Volume today', fmt.compact(money.volume), 'FCFA'),
        ui.stat('Deals today', fmt.number(money.dealCount)),
        ui.stat('Liquidity demanded', fmt.compact(money.totals('Demand')), 'open requests'),
        ui.stat('Liquidity offered', fmt.compact(money.totals('Offer')), 'open requests')];
    render($('#stats', root), stats.join(''));

    render($('#corridor', root), ui.card('BEAC policy corridor', `<dl>
      <div><dt>Marginal lending facility</dt><dd>${fmt.percent(BEAC_RATES.marginalLending)}</dd></div>
      <div><dt>Main refinancing rate (TIAO)</dt><dd>${fmt.percent(BEAC_RATES.tiao)}</dd></div>
      <div><dt>Deposit facility</dt><dd>${fmt.percent(BEAC_RATES.deposit)}</dd></div>
      ${TENORS.map((t) => `<div><dt>Interbank ${t.id} (today)</dt><dd>${fmt.percent(money.averageRate(t.id))}</dd></div>`).join('')}
    </dl><p class="hint">Policy rates as decided on 14 December 2026.</p>`));

    render($('#banks', root), selected ? '' : ui.card('Banks', ui.table(
      ['Bank', 'Deposit rate', 'Lending rate', 'Demand (open)', 'Offer (open)', 'Lent today', 'Borrowed today', 'Net position'],
      money.banks.map((b) => {
        const open = (side) => money.requests.filter((r) => r.bank === b.id && r.side === side).reduce((s, r) => s + r.amount, 0);
        const net = b.lent - b.borrowed;
        return { href: `#/money/${b.id}`, cells: [
          ui.nameCell(ui.logo(b.id, 30), b.short, b.name), fmt.percent(b.depositRate), fmt.percent(b.lendingRate),
          fmt.compact(open('Demand')), fmt.compact(open('Offer')), fmt.compact(b.lent), fmt.compact(b.borrowed),
          `<span class="${net >= 0 ? 'up' : 'down'}">${fmt.compact(net)}</span>`] };
      }))));

    const requests = (side) => money.requests.filter((r) => r.side === side && concerns(r)).slice(0, 10).map((r) => ({
      cells: [fmt.clock(r.time), bankName(r.bank), r.tenor, r.type, fmt.compact(r.amount), fmt.percent(r.rate)],
    }));
    const headers = ['Time', 'Bank', 'Tenor', 'Type', 'Amount', 'Rate'];
    render($('#books', root),
      ui.card('Pending demands (borrowing)', ui.table(headers, requests('Demand'), 'No open demand')) +
      ui.card('Pending offers (lending)', ui.table(headers, requests('Offer'), 'No open offer')));

    render($('#deals', root), ui.card('Interbank transactions', ui.table(
      ['Time', 'Lender', 'Borrower', 'Tenor', 'Type', 'Amount (FCFA)', 'Rate', 'Status'],
      money.deals.filter(concerns).slice(0, 15).map((d) => ({
        cells: [fmt.clock(d.time), bankName(d.lender), bankName(d.borrower), d.tenor, d.type, fmt.compact(d.amount), fmt.percent(d.rate), ui.badge(d.status)],
      })))));
  }

  return { update, destroy: () => chart.remove() };
}
