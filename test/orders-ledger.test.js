'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const orders = require('../lib/orders');
const dates = require('../lib/dates');
const ledger = require('../lib/ledger');

function datedOrders() {
  return {
    orders: [
      { id: 1008, date: '15/03/2022' },
      { id: 1004, date: '30/01/2022' },
      { id: 1001, date: '28/12/2021' }
    ]
  };
}

function customerDb() {
  return {
    customers: [{
      id: 1,
      name: 'Meera',
      openingBalance: 0,
      totalBilled: 2432.01,
      totalSettled: 1200,
      balance: 1232.01,
      creditLimit: 5000
    }],
    settlements: [],
    nextSettlementId: 501
  };
}

test('normalizeDateKey returns canonical sortable ISO date keys', () => {
  assert.equal(dates.normalizeDateKey('2022-03-15'), '2022-03-15');
  assert.equal(dates.normalizeDateKey('15/03/2022'), '2022-03-15');
  assert.equal(dates.getFiscalYear('15/03/2022'), 'FY21-22');
  assert.equal(dates.getFiscalYear('2022-03-15'), 'FY21-22');
});

test('orders.list default ordering is newest-first by calendar date', () => {
  assert.deepEqual(orders.list(datedOrders()).map((order) => order.date), [
    '15/03/2022', '30/01/2022', '28/12/2021'
  ]);
});

test('YYYY-MM-DD from filter includes the start date and later dates', () => {
  assert.deepEqual(orders.list(datedOrders(), { from: '2022-01-30' }).map((order) => order.date), [
    '15/03/2022', '30/01/2022'
  ]);
});

test('YYYY-MM-DD to filter includes the end date and earlier dates', () => {
  assert.deepEqual(orders.list(datedOrders(), { to: '2022-01-30' }).map((order) => order.date), [
    '30/01/2022', '28/12/2021'
  ]);
});

test('CURRENT BEHAVIOUR: numeric settlement amount updates Meera to ₹732.01', () => {
  const db = customerDb();
  const result = ledger.recordSettlement(db, 1, 500);

  assert.equal(result.ok, true);
  assert.equal(result.settlement.amount, 500);
  assert.equal(db.customers[0].totalSettled, 1700);
  assert.equal(db.customers[0].balance, 732.01);
});

test('string settlement amount is normalized before updating the ledger', () => {
  const db = customerDb();
  const result = ledger.recordSettlement(db, 1, '500');

  assert.equal(result.ok, true);
  assert.equal(db.customers[0].totalSettled, 1700);
  assert.equal(db.customers[0].balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('CURRENT BEHAVIOUR: zero and negative settlement amounts are rejected', () => {
  for (const amount of [0, -1]) {
    const db = customerDb();
    const result = ledger.recordSettlement(db, 1, amount);

    assert.equal(result.ok, false);
    assert.equal(db.customers[0].totalSettled, 1200);
    assert.equal(db.settlements.length, 0);
  }
});

test('nonnumeric string settlement is rejected without changing the ledger', () => {
  const db = customerDb();
  const result = ledger.recordSettlement(db, 1, 'nope');

  assert.equal(result.ok, false);
  assert.equal(db.customers[0].totalSettled, 1200);
  assert.equal(db.customers[0].balance, 1232.01);
  assert.equal(db.settlements.length, 0);
});

test('Order history sorts real dates newest-first and applies inclusive ISO date filters', () => {
  const db = datedOrders();

  assert.equal(dates.normalizeDateKey('15/03/2022'), '2022-03-15');
  assert.deepEqual(orders.list(db).map((order) => order.id), [1008, 1004, 1001]);
  assert.deepEqual(orders.list(db, { from: '2022-01-30' }).map((order) => order.id), [1008, 1004]);
  assert.deepEqual(orders.list(db, { to: '2022-01-30' }).map((order) => order.id), [1004, 1001]);
});

test('Settlement normalizes a JSON string amount and rejects invalid amounts', () => {
  const db = customerDb();
  const result = ledger.recordSettlement(db, 1, '500');

  assert.equal(result.ok, true);
  assert.equal(result.settlement.amount, 500);
  assert.equal(db.customers[0].totalSettled, 1700);
  assert.equal(db.customers[0].balance, 732.01);

  for (const amount of [0, -1, 'nope']) {
    const invalidDb = customerDb();
    const invalidResult = ledger.recordSettlement(invalidDb, 1, amount);

    assert.equal(invalidResult.ok, false, `amount ${String(amount)} should be rejected`);
    assert.equal(invalidDb.customers[0].totalSettled, 1200);
    assert.equal(invalidDb.customers[0].balance, 1232.01);
    assert.equal(invalidDb.settlements.length, 0);
  }
});

test('Settlement coerces an existing string totalSettled before adding', () => {
  const db = customerDb();
  db.customers[0].totalSettled = '1200';

  const result = ledger.recordSettlement(db, 1, 500);

  assert.equal(result.ok, true);
  assert.equal(db.customers[0].totalSettled, 1700);
  assert.equal(typeof db.customers[0].totalSettled, 'number');
  assert.equal(db.customers[0].balance, 732.01);
});

test('Settlement rejects an amount that rounds to zero cents', () => {
  const db = customerDb();
  const result = ledger.recordSettlement(db, 1, 0.001);

  assert.equal(result.ok, false);
  assert.equal(db.customers[0].totalSettled, 1200);
  assert.equal(db.customers[0].balance, 1232.01);
  assert.equal(db.settlements.length, 0);
});
