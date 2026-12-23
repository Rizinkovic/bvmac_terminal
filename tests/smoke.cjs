// Opens every page in the real app, fails on any console error and saves screenshots.
// Run with: npx electron tests/smoke.cjs [output folder]
const { app, BrowserWindow } = require('electron');
const fs = require('fs');
const path = require('path');

const last = process.argv.at(-1);
const output = path.resolve(last.endsWith('.cjs') ? 'smoke' : last);
const pages = ['overview', 'markets', 'instrument/SOCAPALM', 'instrument/ECMR9', 'instrument/RENAP', 'money', 'money/AFB', 'brokers', 'brokers/EXCA', 'about', 'portfolio'];
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// A fresh profile, so a language or theme saved by an earlier run cannot change the result.
app.setPath('userData', fs.mkdtempSync(path.join(require('os').tmpdir(), 'bvmac-smoke-')));

app.whenReady().then(async () => {
  fs.mkdirSync(output, { recursive: true });
  const errors = [];
  const win = new BrowserWindow({ width: 1440, height: 900, webPreferences: { sandbox: true } });
  win.webContents.on('console-message', (event) => {
    if (event.level === 'error' || event.level === 'warning') errors.push(event.message);
  });
  await win.loadFile(path.join(__dirname, '..', 'src', 'renderer', 'index.html'));
  const run = (code) => win.webContents.executeJavaScript(code);
  const shot = async (name) => fs.writeFileSync(path.join(output, `${name}.png`), (await win.webContents.capturePage()).toPNG());

  for (const lang of ['en', 'fr']) {
    if (lang === 'fr') await run(`document.querySelector('[data-lang=fr]').click()`);
    for (const page of pages) {
    await run(`location.hash = '#/${page}'`);
    await wait(3500);
    await shot(`${lang}-${page.replace('/', '-')}`);
    if (!(await run(`document.querySelector('#page').children.length > 0`))) errors.push(`Empty page: ${page}`);
    const overflow = await run('document.documentElement.scrollWidth - window.innerWidth');
    if (overflow > 0) errors.push(`${page} is ${overflow}px too wide`);
  }
  }

  // Exercise the controls.
  await run(`location.hash = '#/instrument/SEMC'`);
  await wait(1000);
  for (const selector of ['[data-range="1D"]', '[data-style="line"]', '#averages', '[data-range="5Y"]', '[data-style="candles"]', '#theme']) {
    await run(`document.querySelector('${selector}').click()`);
    await wait(1800);
  }
  await shot('dark-instrument');
  await run(`document.querySelector('.trade .buy').click()`);
  if (!(await run(`localStorage.getItem('demoAccount')?.includes('SEMC')`))) errors.push('Demo buy failed');
  await run(`location.hash = '#/portfolio'`);
  await wait(1500);
  await shot('demo-portfolio');
  await run(`location.hash = '#/overview'`);
  await wait(500);
  await run(`document.querySelector('#indexStyle [data-v=candles]').click()`);
  const before = await run(`getComputedStyle(document.querySelector('#ticker')).transform`);
  await wait(2000);
  if (before === await run(`getComputedStyle(document.querySelector('#ticker')).transform`)) errors.push('Price band is not moving');
  await run(`location.hash = '#/overview'`);
  await wait(3000);
  await shot('dark-overview');
  win.setSize(1024, 640);
  await wait(2000);
  await shot('small-window');
  const overflow = await run('document.documentElement.scrollWidth - window.innerWidth');
  if (overflow > 0) errors.push(`small window is ${overflow}px too wide`);
  await run(`document.querySelector('#theme').click()`);

  console.log(errors.length ? `FAILED\n${[...new Set(errors)].join('\n')}` : 'PASSED');
  app.exit(errors.length ? 1 : 0);
});
