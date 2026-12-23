// Starts the simulation, the clock and the page router.
import { t, dateLocale, getLanguage, initLanguage, setLanguage, translatePage } from './i18n.js';
import { Market, isWithinMarketHours } from './engine/market.js';
import { MoneyMarket } from './engine/moneyMarket.js';
import { $, render, escapeHtml } from './ui/dom.js';
import * as fmt from './ui/format.js';
import { instrumentLogo } from './ui/components.js';
import { overview } from './pages/overview.js';
import { markets } from './pages/markets.js';
import { instrument } from './pages/instrument.js';
import { moneyMarket } from './pages/moneyMarket.js';
import { brokers } from './pages/brokers.js';
import { about } from './pages/about.js';
import { portfolio } from './pages/portfolio.js';
import { loadAccount } from './engine/account.js';

const PAGES = { overview, markets, instrument, money: moneyMarket, brokers, about, portfolio };
const TICK_MS = 1500;

// Preferences are remembered between launches.
function loadSettings() {
  const defaults = { theme: 'light', followHours: false, range: '6M', style: 'candles', averages: true, sort: 'trades' };
  try {
    return { ...defaults, ...JSON.parse(localStorage.getItem('settings')) };
  } catch {
    return defaults;
  }
}
const saveSettings = () => {
  try { localStorage.setItem('settings', JSON.stringify(settings)); } catch { /* preferences are optional */ }
};

const settings = loadSettings();
initLanguage(settings);
saveSettings();
const now = new Date();
const context = { settings, market: new Market(now), money: new MoneyMarket(now), indexTicks: [], account: loadAccount() };
const { market, money, indexTicks } = context;
market.warmUp(now);
money.warmUp(now);

// Index points for the start-up chart, rebuilt from the trades already simulated.
function seedIndex() {
  const trades = market.instruments.filter((x) => x.type === 'equity').flatMap((x) => x.trades).sort((a, b) => a.time - b.time);
  const prices = new Map(market.instruments.map((x) => [x.id, x.previousClose]));
  for (const trade of trades) {
    prices.set(trade.instrument, trade.price);
    indexTicks.push({ time: trade.time, value: market.indexValue((x) => prices.get(x.id)) });
  }
}
seedIndex();

let page = null;

function showPage() {
  const [, name = 'overview', id] = location.hash.split('/');
  const create = PAGES[name] ?? overview;
  page?.destroy?.();
  const root = $('#page');
  root.innerHTML = '';
  page = create(root, context, id);
  page.update();
  const active = name === 'instrument' ? 'markets' : name;
  for (const link of $('#nav').children) link.classList.toggle('on', link.dataset.page === active);
  window.scrollTo(0, 0);
  saveSettings();
}

// The band lists every security twice, so the loop has no gap. Only the text inside each item
// changes on a tick, which keeps the animation running smoothly.
const band = [...market.instruments, ...market.instruments];
function updateTicker() {
  const track = $('#ticker');
  if (!track.children.length) track.innerHTML = band.map((x) => `<a href="#/instrument/${x.id}"></a>`).join('');
  band.forEach((x, i) => {
    render(track.children[i], `${instrumentLogo(x, 18)}<b>${x.short}</b>${fmt.price(x, x.last)} ${fmt.change(market.change(x))}`);
  });
  track.style.animationDuration = `${market.instruments.length * 4}s`;
}

// The clock and the date always come from the computer.
function updateClock() {
  const date = new Date();
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const open = isWithinMarketHours(date);
  $('#time').textContent = date.toLocaleTimeString(dateLocale());
  $('#date').textContent = `${date.toLocaleDateString(dateLocale(), { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })} · ${zone}`;
  const state = open ? ['open', t('Market open')] : settings.followHours ? ['closed', t('Market closed')] : ['extended', t('Off-hours simulation')];
  render($('#session'), `<span class="session ${state[0]}">${state[1]}</span>`);
}

function tick() {
  const date = new Date();
  if (!settings.followHours || isWithinMarketHours(date)) {
    market.step(date);
    money.step(date);
    // If the computer clock was moved backwards, restart the index line.
    if (indexTicks.at(-1)?.time > date.getTime()) indexTicks.length = 0;
    indexTicks.push({ time: date.getTime(), value: market.indexValue() });
    // Keep the index chart limited to today.
    const midnight = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
    while (indexTicks.length && (indexTicks[0].time < midnight || indexTicks.length > 4000)) indexTicks.shift();
  }
  updateTicker();
  page.update();
}

function setUpControls() {
  document.documentElement.dataset.theme = settings.theme;
  $('#theme').addEventListener('click', () => {
    settings.theme = settings.theme === 'light' ? 'dark' : 'light';
    document.documentElement.dataset.theme = settings.theme;
    showPage(); // charts read their colours when they are created
  });

  const language = $('#language');
  language.addEventListener('click', (event) => {
    const choice = event.target.dataset.lang;
    if (!choice || choice === getLanguage()) return;
    setLanguage(settings, choice);
    saveSettings();
    applyLanguage(); // redraws the screen; the simulation keeps running
  });

  const hours = $('#followHours');
  hours.checked = settings.followHours;
  hours.addEventListener('change', () => {
    settings.followHours = hours.checked;
    saveSettings();
    updateClock();
  });

  const search = $('#search');
  const results = $('#results');
  const find = () => {
    const query = search.value.trim().toLowerCase();
    return query ? market.instruments.filter((x) => `${x.short} ${x.name} ${x.isin}`.toLowerCase().includes(query)).slice(0, 8) : [];
  };
  search.addEventListener('input', () => {
    results.innerHTML = find().map((x) => `<a href="#/instrument/${x.id}">${instrumentLogo(x, 22)}<b>${x.short}</b><small>${escapeHtml(x.name)}</small></a>`).join('');
  });
  const clearSearch = () => { search.value = ''; results.innerHTML = ''; };
  search.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') clearSearch();
    const [first] = find();
    if (event.key !== 'Enter' || !first) return;
    location.hash = `#/instrument/${first.id}`;
    clearSearch();
  });
  results.addEventListener('click', clearSearch);

  // Table rows with data-href behave like links.
  const open = (event) => {
    const row = event.target.closest('[data-href]');
    if (row) location.hash = row.dataset.href;
  };
  document.addEventListener('click', open);
  document.addEventListener('keydown', (event) => { if (event.key === 'Enter') open(event); });
}

function applyLanguage() {
  translatePage();
  for (const b of $('#language').children) b.classList.toggle('on', b.dataset.lang === getLanguage());
  $('#search').value = '';
  $('#results').innerHTML = '';
  showPage();
  updateTicker();
  updateClock();
}

setUpControls();
window.addEventListener('hashchange', showPage);
applyLanguage();
setInterval(updateClock, 1000);
setInterval(tick, TICK_MS);
