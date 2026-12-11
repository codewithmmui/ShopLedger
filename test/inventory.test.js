'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const inventory = require('../lib/inventory');
const orders = require('../lib/orders');

function product(overrides) {
  return Object.assign({ id: 1, sku: 'SKU-1', name: 'Rice', hsn: '1006', price: 100, stock: 1, reserved: 0 }, overrides);
}

function readDbCopy() {
  return JSON.parse(fs.readFileSync(path.join(__dirname, '../data/db.json'), 'utf8'));
}

function productBySku(db, sku) {
  return db.products.find((entry) => entry.sku === sku);
}

test('inventory.check allows buying the last sellable unit', () => {
  const p = product({ stock: 1, reserved: 0 });
  const result = inventory.check([p], [{ id: p.id, qty: 1 }]);

  assert.deepEqual(result, { ok: true });
});

test('CURRENT BEHAVIOUR: inventory.check rejects a quantity above sellable stock', () => {
  const p = product({ stock: 1, reserved: 0 });
  const result = inventory.check([p], [{ id: p.id, qty: 2 }]);

  assert.deepEqual(result, { ok: false, msg: 'Rice is out of stock (1 sellable available)' });
});

test('CURRENT BEHAVIOUR: inventory.check permits a zero quantity', () => {
  const p = product({ stock: 1, reserved: 0 });
  assert.deepEqual(inventory.check([p], [{ id: p.id, qty: 0 }]), { ok: true });
});

test('inventory.check allows one unreserved unit when stock is 4 and reserved is 3', () => {
  const p = product({ stock: 4, reserved: 3 });
  const result = inventory.check([p], [{ id: p.id, qty: 1 }]);

  assert.deepEqual(result, { ok: true });
});

test('cancelling a pending order restores stock once and leaves reserved units unchanged', () => {
  const p = product({ stock: 5, reserved: 2 });
  const item = { id: p.id, sku: p.sku, name: p.name, hsn: p.hsn, price: p.price, qty: 2 };
  const db = {
    products: [p],
    orders: [{ id: 42, status: 'pending', paymentMode: 'cash', items: [item], total: 200 }]
  };

  const before = { stock: p.stock, reserved: p.reserved };
  inventory.reserve(db.products, db.orders[0].items);
  const afterReserve = { stock: p.stock, reserved: p.reserved };
  const result = orders.cancel(db, 42, 'test cancellation');
  const afterCancel = { stock: p.stock, reserved: p.reserved };
  const secondCancel = orders.cancel(db, 42, 'repeat cancellation');

  assert.deepEqual(before, { stock: 5, reserved: 2 });
  assert.deepEqual(afterReserve, { stock: 3, reserved: 2 });
  assert.deepEqual(afterCancel, { stock: 5, reserved: 2 });
  assert.equal(result.ok, true);
  assert.equal(secondCancel.ok, false);
  assert.deepEqual({ stock: p.stock, reserved: p.reserved }, { stock: 5, reserved: 2 });
});

test('inventory.check permits the last sellable unit but never more', () => {
  const p = product({ stock: 4, reserved: 3 });

  assert.deepEqual(inventory.check([p], [{ id: p.id, qty: 1 }]), { ok: true });
  assert.equal(inventory.check([p], [{ id: p.id, qty: 2 }]).ok, false);
  assert.equal(inventory.check([p], [
    { id: p.id, qty: 1 },
    { id: p.id, qty: 1 }
  ]).ok, false);
});

test('cancelling a pending order restores stock exactly once', () => {
  const p = product({ stock: 5, reserved: 2 });
  const item = { id: p.id, sku: p.sku, name: p.name, hsn: p.hsn, price: p.price, qty: 2 };
  const db = {
    products: [p],
    orders: [{ id: 42, status: 'pending', paymentMode: 'cash', items: [item], total: 200 }]
  };

  inventory.reserve(db.products, db.orders[0].items);
  assert.deepEqual({ stock: p.stock, reserved: p.reserved }, { stock: 3, reserved: 2 });

  const result = orders.cancel(db, 42, 'test cancellation');
  assert.equal(result.ok, true);
  assert.deepEqual({ stock: p.stock, reserved: p.reserved }, { stock: 5, reserved: 2 });

  const secondCancel = orders.cancel(db, 42, 'repeat cancellation');
  assert.equal(secondCancel.ok, false);
  assert.deepEqual({ stock: p.stock, reserved: p.reserved }, { stock: 5, reserved: 2 });
});

test('real DRY-001 fixture sells exactly its one unreserved unit', () => {
  const db = readDbCopy();
  const dry = productBySku(db, 'DRY-001');

  assert.equal(dry.stock, 1);
  assert.equal(dry.reserved, 0);
  assert.equal(inventory.check(db.products, [{ id: dry.id, qty: 1 }]).ok, true);
  assert.equal(inventory.check(db.products, [{ id: dry.id, qty: 2 }]).ok, false);
});

test('real SPC-001 fixture sells only its remaining unreserved unit', () => {
  const db = readDbCopy();
  const spice = productBySku(db, 'SPC-001');

  assert.equal(spice.stock, 4);
  assert.equal(spice.reserved, 3);
  assert.equal(inventory.check(db.products, [{ id: spice.id, qty: 1 }]).ok, true);
  assert.equal(inventory.check(db.products, [{ id: spice.id, qty: 2 }]).ok, false);
});

test('real pending order #1007 cancels and restores stock exactly once', () => {
  const db = readDbCopy();
  const order = db.orders.find((entry) => entry.id === 1007);
  const before = Object.fromEntries(order.items.map((item) => {
    const p = productBySku(db, item.sku);
    return [p.id, p.stock];
  }));

  assert.equal(order.status, 'pending');
  const cancelled = orders.cancel(db, 1007, 'test fixture cancellation');
  assert.equal(cancelled.ok, true);
  assert.equal(order.status, 'cancelled');
  for (const item of order.items) {
    const p = productBySku(db, item.sku);
    assert.equal(p.stock, before[p.id] + item.qty);
  }

  const afterFirstCancel = order.items.map((item) => productBySku(db, item.sku).stock);
  assert.equal(orders.cancel(db, 1007, 'repeat fixture cancellation').ok, false);
  assert.deepEqual(order.items.map((item) => productBySku(db, item.sku).stock), afterFirstCancel);
});
