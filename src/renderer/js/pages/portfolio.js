import { t } from '../i18n.js';
import { $, render } from '../ui/dom.js';
import * as fmt from '../ui/format.js';
import * as ui from '../ui/components.js';
import { START_CASH, newAccount, saveAccount } from '../engine/account.js';

export function portfolio(root, { market, account }) {
  root.innerHTML = `<div class="title"><h1>${t('Demo account')}</h1><p>${t('Virtual money for practice. To trade, open any share or bond.')}</p></div>
    <div class="column"><div class="stats" id="stats"></div><div id="tables" class="column"></div>
    <div><a class="button" href="#/markets">${t('Choose a security')}</a> <button class="button" id="reset">${t('Reset account')}</button></div></div>`;
  const reset = $('#reset', root);
  let armed = false; // two clicks, so the account is not wiped by accident
  reset.addEventListener('click', () => {
    if (!armed) { armed = true; reset.textContent = t('Click again to confirm'); return; }
    Object.assign(account, newAccount());
    saveAccount(account);
    armed = false;
    reset.textContent = t('Reset account');
    update();
  });

  function update() {
    const held = Object.entries(account.positions).map(([id, p]) => {
      const x = market.byId.get(id);
      return x && { x, p, value: market.amount(x, x.last, p.quantity) };
    }).filter(Boolean);
    const invested = held.reduce((s, h) => s + h.value, 0);
    const total = account.cash + invested;
    render($('#stats', root), [
      ui.stat(t('Total value'), fmt.number(total), 'FCFA'),
      ui.stat(t('Cash'), fmt.number(account.cash), 'FCFA'),
      ui.stat(t('Invested'), fmt.number(invested), 'FCFA'),
      ui.stat(t('Total return'), fmt.change((total / START_CASH - 1) * 100), `${fmt.number(total - START_CASH)} FCFA`),
    ].join(''));
    render($('#tables', root),
      ui.card(t('Positions'), ui.table([t('Security'), t('Qty'), t('Price'), t('Value (FCFA)'), t('Gain / loss')], held.map(({ x, p, value }) => ({
        href: `#/instrument/${x.id}`, cells: [x.short, fmt.number(p.quantity), fmt.price(x, x.last), fmt.number(value), fmt.number(value - p.cost)],
      })))) +
      ui.card(t('My orders'), ui.table([t('Time'), t('Security'), t('Type'), t('Qty'), t('Price'), t('Value (FCFA)')], account.orders.slice(0, 20).map((o) => ({
        cells: [fmt.clock(o.time), market.byId.get(o.id)?.short ?? o.id, t(o.side === 'buy' ? 'Buy' : 'Sell'), fmt.number(o.quantity), fmt.number(o.price, o.price % 1 ? 2 : 0), fmt.number(o.value)],
      })))));
  }
  return { update };
}
