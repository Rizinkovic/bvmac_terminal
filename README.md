# BVMAC Terminal

Offline Windows desktop terminal that simulates trading on the Central African Securities
Exchange (BVMAC) and the Cameroon interbank money market. Author and owner: **Song Richard**.

## Features
- **Overview:** ongoing and pending transactions, active buyers and sellers, volumes, index,
  most wanted and most active securities, live transactions, movers, top brokers, news wire.
- **Markets:** 8 listed shares and 31 bond lines.
- **Security pages:** candle/line chart (1D to 5Y) with volume and moving averages, order book,
  key statistics, performance, history with CSV export, news.
- **Money market:** the 18 commercial banks, rates, demands, offers, interbank deals, BEAC corridor.
- **Brokers:** 30 approved firms ranked by transactions, value or orders, with a page each.
- Light and dark themes, search, ticker, computer clock and time zone, preferences remembered.
- Works without internet (all web requests are blocked). No account.

## Languages
English and French. The installer asks for the language; the FR/EN button changes it later.
The portable version follows the Windows language. French text is in `src/renderer/js/i18n.js`.

## Get the Windows installer (GitHub)
1. Create a repository and upload everything in this folder (keep the hidden `.github` folder):
   ```
   git init -b main && git add . && git commit -m "BVMAC Terminal 1.0.0"
   git remote add origin https://github.com/<you>/bvmac-terminal.git && git push -u origin main
   ```
2. Open the **Actions** tab and wait for "Build Windows app" to finish.
3. Download the `BVMAC-Terminal-windows` artifact. It holds:
   - `BVMAC-Terminal-Setup-1.0.0.exe` (installer with licence screen)
   - `BVMAC-Terminal-Portable-1.0.0.exe` (runs without installing)
4. Every successful build of `main` is also published under **Releases** (for example `v1.0.0-build.12`).
   Pushing a tag such as `v1.0.1` publishes a release with that name.

Both work on Windows 10 and 11, 64-bit and 32-bit. The files are not code-signed, so Windows
SmartScreen may warn on first run: choose **More info > Run anyway**.

## Logos (please check them before showing the app)
The build downloads logos from the websites listed in `src/renderer/js/data/reference.js`
and packs them inside the app; users download nothing. Some websites may be wrong, offline
or missing, and those organisations show an initials badge.
After the first build, open the `review-logos-and-screenshots` artifact. To fix a logo,
put a file named after the organisation id (for example `SOCAPALM.png`) in
`src/renderer/logos/`, then run `npm run logos` and commit. Files there are never overwritten.
The logos are trademarks of their owners; get permission before distributing widely.

## Run on your own computer (Node.js 22 or newer)
```
npm install
npm run logos    # optional, needs internet
npm start        # run the app
npm test         # engine tests
npm run test:app # opens every page and checks for errors
npm run dist     # build the .exe files (on Windows)
```

## Code map
| Path | Role |
|---|---|
| `src/main/main.js` | Creates the window, blocks network access |
| `src/renderer/js/data/reference.js` | Real names, codes, reference prices (edit here) |
| `src/renderer/js/engine/` | Simulation: order book, history, money market, metrics, news |
| `src/renderer/js/pages/` | One file per screen |
| `src/renderer/js/ui/` | Formatting, shared components, charts, screen updates |
| `src/renderer/js/app.js` | Start-up, navigation, 1.5 s market tick |
| `tests/` | Engine tests and full-app smoke test |

Each page function builds its layout and returns `update()` (called every tick) and
optionally `destroy()`. The engine has no screen code.

## What is real and what is simulated
Real: organisation names, ISINs, bond labels and coupons, share counts, dividends, reference
prices and index level (BVMAC bulletins, October and 14 December 2026), BEAC policy rates.
Simulated: every trade, order, volume, price history, ranking, bank rate and news item.
Company news is generated from simulated trading on purpose, so that no invented event is
attributed to a real company.

Sources: [BVMAC](https://www.bvm-ac.org/) · [broker list](https://www.bvm-ac.org/societes-de-bourse-par-pays/) · [L'Economie quotes](https://leconomie.info/marches)

## Known limits and ideas
- Activity is busier than on the real exchange, to make the dynamics visible.
- "Follow market hours" (Mon-Fri 09:00-15:30, computer time) pauses live activity outside
  those hours. These hours are a simulator setting, not the official BVMAC timetable.
- Bank lists differ between sources (18 or 19); Union Bank of Cameroon is not included.
- Maturity dates of some BDEAC lines are approximate. Yields use a simple approximation.
- History is simulated for 5 years even for more recently listed shares (except Renaprov).
- Simulated activity restarts at each launch; the price history stays the same.
- Ideas for version 2: watchlists, a practice portfolio, PDF reports.
