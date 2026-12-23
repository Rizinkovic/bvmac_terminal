import test from 'node:test';
import assert from 'node:assert/strict';
import { newAccount, placeOrder, START_CASH } from '../src/renderer/js/engine/account.js';

const market = { amount: (x, price, quantity) => price * quantity };
const share = { id: 'A', last: 1000, asks: [], bids: [] };

test('demo account buys, sells and refuses impossible orders', () => {
  const account = newAccount();
  assert.equal(placeOrder(account, market, share, 'buy', 10), null);
  assert.equal(account.cash, START_CASH - 10000);
  assert.ok(placeOrder(account, market, share, 'sell', 11));
  assert.ok(placeOrder(account, market, share, 'buy', 1.5));
  assert.ok(placeOrder(account, market, share, 'buy', 1_000_000));
  assert.equal(placeOrder(account, market, share, 'sell', 10), null);
  assert.equal(account.cash, START_CASH);
  assert.deepEqual(account.positions, {});
});
