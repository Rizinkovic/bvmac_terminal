# BVMAC Terminal
Offline Windows 10/11 (64-bit) market terminal with simulated data. Author: Song Richard.

## Get the installer
Push this folder to GitHub, open **Actions**, run *Build Windows installer*, download the artifact.
Run locally: `npm install` then `npm start` (Node 22).

## Code map
- `main.js`: window
- `app/data.js`: securities, brokers, banks, simulator
- `app/app.js`: pages, chart, CSV export
- `app/style.css`: design

## Next steps
Official logos, saved history between launches, French UI, app icon, tests.
Check broker and bank lists against current COSUMAF and COBAC lists.
