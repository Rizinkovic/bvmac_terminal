import { t, country } from '../i18n.js';
import { $, render, escapeHtml } from '../ui/dom.js';
import * as fmt from '../ui/format.js';
import * as ui from '../ui/components.js';

const SORTS = { trades: 'Transactions executed', value: t('Value traded'), orders: t('Orders sent') };

export function brokers(root, { market, settings }, brokerId) {
  const selected = market.brokers.find((b) => b.id === brokerId);
  root.innerHTML = selected
    ? `<div class="title row">${ui.logo(selected.id, 56)}<div><h1>${escapeHtml(selected.name)}</h1><p><a href="#/brokers">← ${t('All brokers')}</a> · ${country(selected.country)}</p></div></div>
       <div class="stats" id="stats"></div><div id="detail"></div>`
    : `<div class="title"><h1>${t('Brokers')}</h1><p>${t("Brokerage firms approved by COSUMAF, ranked on today's simulated activity")}</p></div>
       <div class="tabs" id="sorts">${Object.entries(SORTS).map(([k, v]) => `<button data-sort="${k}">${t(v)}</button>`).join('')}</div>
       <div class="grid podium" id="podium"></div><div id="ranking"></div>`;

  const ranked = () => [...market.brokers].sort((a, b) => b[settings.sort] - a[settings.sort] || b.value - a.value);

  function updateDetail() {
    const b = selected;
    const rank = ranked().indexOf(b) + 1;
    render($('#stats', root), [
      ui.stat(t('Rank'), `#${rank}`, t(SORTS[settings.sort]).toLowerCase()),
      ui.stat(t('Transactions'), fmt.number(b.trades)), ui.stat(t('Value traded'), fmt.compact(b.value), 'FCFA'),
      ui.stat(t('Bought'), fmt.compact(b.bought), 'FCFA'), ui.stat(t('Sold'), fmt.compact(b.sold), 'FCFA'),
      ui.stat(t('Orders sent'), fmt.number(b.orders)),
    ].join(''));
    const trades = market.tape.filter((t) => t.buyBroker === b.id || t.sellBroker === b.id).slice(0, 20);
    render($('#detail', root), ui.card(t('Latest transactions'),
      ui.table([t('Time'), t('Security'), t('Price'), t('Qty'), t('Value'), t('Brokers'), t('Status')], ui.tradeRows(market, trades), t('No recent transaction'))));
  }

  function updateRanking() {
    for (const button of $('#sorts', root).children) button.classList.toggle('on', button.dataset.sort === settings.sort);
    const list = ranked();
    const total = list.reduce((s, b) => s + b.value, 0) || 1;
    render($('#podium', root), list.slice(0, 3).map((b, i) => `
      <a class="card medal m${i + 1}" href="#/brokers/${b.id}">${ui.logo(b.id, 46)}<small>#${i + 1}</small>
      <b>${escapeHtml(b.name)}</b><span>${fmt.number(b.trades)} ${t('transactions')} · ${fmt.compact(b.value)} FCFA</span></a>`).join(''));
    render($('#ranking', root), ui.card(t('Ranking'), ui.table(
      ['#', t('Broker'), t('Country'), t('Transactions'), t('Value (FCFA)'), t('Bought'), t('Sold'), t('Orders'), t('Market share')],
      list.map((b, i) => ({ href: `#/brokers/${b.id}`, cells: [
        i + 1, ui.nameCell(ui.logo(b.id, 30), escapeHtml(b.name), ''), country(b.country), fmt.number(b.trades), fmt.compact(b.value),
        fmt.compact(b.bought), fmt.compact(b.sold), fmt.number(b.orders),
        `<div class="bar"><i style="width:${(b.value / total) * 100}%"></i></div>${fmt.percent((b.value / total) * 100, 1)}`,
      ] })))));
  }

  const update = selected ? updateDetail : updateRanking;
  if (!selected) {
    $('#sorts', root).addEventListener('click', (event) => {
      const button = event.target.closest('button');
      if (!button) return;
      settings.sort = button.dataset.sort;
      update();
    });
  }
  return { update };
}
