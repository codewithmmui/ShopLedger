'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const inventory = require('../lib/inventory');
const orders = require('../lib/orders');

function product(overrides) {
  return Object.assign({ id: 1, sku: 'SKU-1', name: 'Rice', hsn: '1006', price: 100, stock: 1, reserved: 0 }, overrides);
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
