// TradingView-style charts, drawn with the open-source Lightweight Charts library.
const lib = () => window.LightweightCharts;
const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

// Lightweight Charts works in UTC, so shift timestamps to display the computer's local time.
import { t, dateLocale } from '../i18n.js';
import * as fmt from './format.js';
export const localSeconds = (ms) => Math.floor(ms / 1000) - new Date(ms).getTimezoneOffset() * 60;

export function createChart(container) {
  return lib().createChart(container, {
    autoSize: true,
    localization: { locale: dateLocale() },
    layout: { background: { color: 'transparent' }, textColor: css('--muted'), fontFamily: 'Segoe UI, sans-serif' },
    grid: { vertLines: { color: css('--line') }, horzLines: { color: css('--line') } },
    rightPriceScale: { borderVisible: false },
    timeScale: { borderVisible: false, timeVisible: true, secondsVisible: false },
    crosshair: { mode: lib().CrosshairMode.Normal },
  });
}

export function addPriceSeries(chart, style, decimals) {
  const priceFormat = { type: 'custom', minMove: decimals ? 0.01 : 1, formatter: (v) => fmt.number(v, decimals) };
  const up = css('--up');
  const down = css('--down');
  if (style === 'candles') {
    return chart.addSeries(lib().CandlestickSeries, {
      upColor: up, downColor: down, borderVisible: false, wickUpColor: up, wickDownColor: down, priceFormat,
    });
  }
  return chart.addSeries(lib().AreaSeries, {
    lineColor: css('--accent'), topColor: `${css('--accent')}55`, bottomColor: `${css('--accent')}00`, lineWidth: 2, priceFormat,
  });
}

export function addVolumeSeries(chart) {
  const series = chart.addSeries(lib().HistogramSeries, { priceScaleId: 'volume', priceFormat: { type: 'custom', minMove: 1, formatter: fmt.compact }, lastValueVisible: false, priceLineVisible: false });
  chart.priceScale('volume').applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });
  return series;
}

export function addLineSeries(chart, color) {
  return chart.addSeries(lib().LineSeries, { color, lineWidth: 1, lastValueVisible: false, priceLineVisible: false });
}
