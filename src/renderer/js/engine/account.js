// Practice account: virtual cash, stored on this computer only. Orders fill at once at the best
// price on screen and do not move the simulated market. No short selling.
export const START_CASH = 10_000_000;
export const newAccount = () => ({ cash: START_CASH, positions: {}, orders: [], realised: 0 });

export const quote = (x, side) => (side === 'buy' ? x.asks[0]?.price : x.bids[0]?.price) ?? x.last;

// Returns an error message, or null when the order is done.
export function placeOrder(account, market, x, side, quantity, time = Date.now()) {
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 1_000_000) return 'Enter a whole quantity of 1 or more.';
  const price = quote(x, side);
  const value = market.amount(x, price, quantity);
  const held = account.positions[x.id] ?? { quantity: 0, cost: 0 };
  if (side === 'buy') {
    if (value > account.cash) return 'Not enough cash.';
    account.cash -= value;
    account.positions[x.id] = { quantity: held.quantity + quantity, cost: held.cost + value };
  } else {
    if (quantity > held.quantity) return 'You do not hold that many.';
    const cost = (held.cost * quantity) / held.quantity;
    account.cash += value;
    account.realised += value - cost;
    if (quantity === held.quantity) delete account.positions[x.id];
    else account.positions[x.id] = { quantity: held.quantity - quantity, cost: held.cost - cost };
  }
  account.orders.unshift({ time, id: x.id, side, quantity, price, value });
  account.orders.length = Math.min(account.orders.length, 100);
  return null;
}

export function loadAccount() {
  try {
    const saved = JSON.parse(localStorage.getItem('demoAccount'));
    if (Number.isFinite(saved?.cash)) return saved;
  } catch { /* start again */ }
  return newAccount();
}
export function saveAccount(account) {
  try { localStorage.setItem('demoAccount', JSON.stringify(account)); } catch { /* keeps working in memory */ }
}
