import { t } from '../i18n.js';
import { $, render } from '../ui/dom.js';
import * as fmt from '../ui/format.js';
import * as ui from '../ui/components.js';

export function markets(root, { market }) {
  let filter = 'equity';
  root.innerHTML = `
    <div class="title"><h1>${t('Markets')}</h1><p>${t('Every security listed on the BVMAC')}</p></div>
    <div class="tabs" id="tabs"><button data-type="equity" class="on">${t('Shares')}</button><button data-type="bond">${t('Bonds')}</button></div>
    <div id="list"></div>`;

  function update() {
    const isShare = filter === 'equity';
    const rows = market.instruments.filter((x) => x.type === filter).map((x) => ({
      href: `#/instrument/${x.id}`,
      cells: [
        ui.nameCell(ui.instrumentLogo(x), x.short, x.name), x.isin, fmt.price(x, x.last), fmt.change(market.change(x)),
        ui.sparkline([...x.history.slice(-40).map((b) => b.close), x.last]),
        x.bids[0] ? fmt.price(x, x.bids[0].price) : '—', x.asks[0] ? fmt.price(x, x.asks[0].price) : '—',
        fmt.number(x.volume), fmt.compact(x.value),
        isShare ? fmt.compact(x.last * x.shares) : fmt.day(x.maturity),
      ],
    }));
    render($('#list', root), ui.card(isShare ? t('Shares (FCFA)') : t('Bonds (price in % of nominal)'), ui.table(
      [t('Security'), 'ISIN', t('Last'), t('Change'), t('40 sessions'), t('Best bid'), t('Best ask'), t('Volume'), t('Value'), isShare ? t('Market cap') : t('Maturity')], rows)));
  }

  $('#tabs', root).addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    filter = button.dataset.type;
    for (const b of button.parentElement.children) b.classList.toggle('on', b === button);
    update();
  });

  return { update };
}
