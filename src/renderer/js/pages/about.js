import { t } from '../i18n.js';
export function about(root) {
  root.innerHTML = `
    <div class="title"><h1>${t('About')}</h1><p>BVMAC Terminal · version 1.0.0</p></div>
    <div class="grid two">
      <section class="card prose"><header><h3>${t('The software')}</h3></header>
        <p>${t(`An offline simulation and analysis terminal for the Central African Securities Exchange (BVMAC) and the Cameroon interbank money market.`)}</p>
        <p>${t(`<b>Created by Song Richard.</b> © 2026 Song Richard. All rights reserved.`)}</p></section>
      <section class="card prose"><header><h3>${t('About the data')}</h3></header>
        <p>${t(`Company, security, broker and bank names are real. Prices start from published levels of December 2026.`)}</p>
        <p>${t(`<b>All trades, orders, volumes, price history, rankings, bank rates and news are simulated.</b> They do not describe the real activity of any organisation and must not be used for investment decisions.`)}</p>
        <p>${t(`This software is not affiliated with or endorsed by the BVMAC, COSUMAF, BEAC or any listed company, broker or bank. Names and logos belong to their owners.`)}</p></section>
    </div>`;
  return { update() {} };
}
