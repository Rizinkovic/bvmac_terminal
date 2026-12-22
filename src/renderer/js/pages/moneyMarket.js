import { t, tenor } from '../i18n.js';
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
      <h1>${selected ? selected.name : t('Money Market')}</h1>
      <p>${selected ? `<a href="#/money">← ${t('All banks')}</a>` : t('Interbank activity of the 18 commercial banks of Cameroon')}</p></div></div>
    <div class="stats" id="stats"></div>
    <div class="grid chart-row">
      <section class="card"><header><h3>${t('7-day interbank rate (TIMP), one year')}</h3><span class="hint">${t('simulated')}</span></header><div class="chart short" id="rateChart"></div></section>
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
      ? [ui.stat(t('Deposit rate'), fmt.percent(selected.depositRate), t('term deposits')),
        ui.stat(t('Lending rate'), fmt.percent(selected.lendingRate), t('customer loans')),
        ui.stat(t('Lent today'), fmt.compact(selected.lent), 'FCFA'),
        ui.stat(t('Borrowed today'), fmt.compact(selected.borrowed), 'FCFA'),
        ui.stat(t('Deals today'), fmt.number(selected.deals))]
      : [ui.stat(t('TIMP 7 days'), fmt.percent(money.averageRate('7D')), t('weighted, today')),
        ui.stat(t('Volume today'), fmt.compact(money.volume), 'FCFA'),
        ui.stat(t('Deals today'), fmt.number(money.dealCount)),
        ui.stat(t('Liquidity demanded'), fmt.compact(money.totals('Demand')), t('open requests')),
        ui.stat(t('Liquidity offered'), fmt.compact(money.totals('Offer')), t('open requests'))];
    render($('#stats', root), stats.join(''));

    render($('#corridor', root), ui.card(t('BEAC policy corridor'), `<dl>
      <div><dt>${t('Marginal lending facility')}</dt><dd>${fmt.percent(BEAC_RATES.marginalLending)}</dd></div>
      <div><dt>${t('Main refinancing rate (TIAO)')}</dt><dd>${fmt.percent(BEAC_RATES.tiao)}</dd></div>
      <div><dt>${t('Deposit facility')}</dt><dd>${fmt.percent(BEAC_RATES.deposit)}</dd></div>
      ${TENORS.map((x) => `<div><dt>${t('Interbank {tenor} (today)', { tenor: tenor(x.id) })}</dt><dd>${fmt.percent(money.averageRate(x.id))}</dd></div>`).join('')}
    </dl><p class="hint">${t('Policy rates as decided on 14 December 2026.')}</p>`));

    render($('#banks', root), selected ? '' : ui.card(t('Banks'), ui.table(
      [t('Bank'), t('Deposit rate'), t('Lending rate'), t('Demand (open)'), t('Offer (open)'), t('Lent today'), t('Borrowed today'), t('Net position')],
      money.banks.map((b) => {
        const open = (side) => money.requests.filter((r) => r.bank === b.id && r.side === side).reduce((s, r) => s + r.amount, 0);
        const net = b.lent - b.borrowed;
        return { href: `#/money/${b.id}`, cells: [
          ui.nameCell(ui.logo(b.id, 30), b.short, b.name), fmt.percent(b.depositRate), fmt.percent(b.lendingRate),
          fmt.compact(open('Demand')), fmt.compact(open('Offer')), fmt.compact(b.lent), fmt.compact(b.borrowed),
          `<span class="${net >= 0 ? 'up' : 'down'}">${fmt.compact(net)}</span>`] };
      }))));

    const requests = (side) => money.requests.filter((r) => r.side === side && concerns(r)).slice(0, 10).map((r) => ({
      cells: [fmt.clock(r.time), bankName(r.bank), tenor(r.tenor), t(r.type), fmt.compact(r.amount), fmt.percent(r.rate)],
    }));
    const headers = [t('Time'), t('Bank'), t('Tenor'), t('Type'), t('Amount'), t('Rate')];
    render($('#books', root),
      ui.card(t('Pending demands (borrowing)'), ui.table(headers, requests('Demand'), t('No open demand'))) +
      ui.card(t('Pending offers (lending)'), ui.table(headers, requests('Offer'), t('No open offer'))));

    render($('#deals', root), ui.card(t('Interbank transactions'), ui.table(
      [t('Time'), t('Lender'), t('Borrower'), t('Tenor'), t('Type'), t('Amount (FCFA)'), t('Rate'), t('Status')],
      money.deals.filter(concerns).slice(0, 15).map((d) => ({
        cells: [fmt.clock(d.time), bankName(d.lender), bankName(d.borrower), tenor(d.tenor), t(d.type), fmt.compact(d.amount), fmt.percent(d.rate), ui.badge(d.status)],
      })))));
  }

  return { update, destroy: () => chart.remove() };
}
