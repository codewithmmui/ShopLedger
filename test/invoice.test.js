'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

function item(name, price, qty, hsn) {
  return { name, price, qty, hsn, gstRate: undefined };
}

const mixedSlabs = [
  item('Rice', 640, 1, '1006'),
  item('Ghee', 450, 1, '0405')
];

function assertCheckout(items, coupon, expected) {
  const totals = pricing.computeTotals(items, coupon);
  assert.equal(totals.subtotal, expected.subtotal);
  assert.equal(totals.discount, expected.discount);
  assert.equal(totals.tax, expected.tax);
  assert.equal(totals.cgst, expected.cgst);
  assert.equal(totals.sgst, expected.sgst);
  assert.equal(totals.total, expected.total);
}

test('Invoice uses 5% and 12% HSN slabs for #1001', () => {
  assertCheckout(mixedSlabs, '', {
    subtotal: 1090, discount: 0, tax: 86, cgst: 43, sgst: 43, total: 1176
  });

  assert.deepEqual(invoice.computeInvoiceFigures({ id: 1001, items: mixedSlabs, coupon: '' }), {
    subtotal: 1090,
    discount: 0,
    tax: 86,
    cgst: 43,
    sgst: 43,
    total: 1176,
    rows: [
      { name: 'Rice', sku: '-', hsn: '1006', qty: 1, price: 640, gstPercent: 5, line: 640, lineTax: 32 },
      { name: 'Ghee', sku: '-', hsn: '0405', qty: 1, price: 450, gstPercent: 12, line: 450, lineTax: 54 }
    ]
  });
});

test('Invoice applies #1002 SAVE10 before slab GST', () => {
  assertCheckout(mixedSlabs, 'SAVE10', {
    subtotal: 1090, discount: 109, tax: 77.4, cgst: 38.7, sgst: 38.7, total: 1058.4
  });

  assert.deepEqual(invoice.computeInvoiceFigures({ id: 1002, items: mixedSlabs, coupon: 'SAVE10' }), {
    subtotal: 1090,
    discount: 109,
    tax: 77.4,
    cgst: 38.7,
    sgst: 38.7,
    total: 1058.4,
    rows: [
      { name: 'Rice', sku: '-', hsn: '1006', qty: 1, price: 640, gstPercent: 5, line: 640, lineTax: 28.8 },
      { name: 'Ghee', sku: '-', hsn: '0405', qty: 1, price: 450, gstPercent: 12, line: 450, lineTax: 48.6 }
    ]
  });
});

test('Invoice honors #1004 SAVE10 cap before 5% GST', () => {
  const items = [item('Groundnut Oil', 1120, 2, '1508')];
  assertCheckout(items, 'SAVE10', {
    subtotal: 2240, discount: 150, tax: 104.5, cgst: 52.25, sgst: 52.25, total: 2194.5
  });

  assert.deepEqual(invoice.computeInvoiceFigures({ id: 1004, items, coupon: 'SAVE10' }), {
    subtotal: 2240,
    discount: 150,
    tax: 104.5,
    cgst: 52.25,
    sgst: 52.25,
    total: 2194.5,
    rows: [
      { name: 'Groundnut Oil', sku: '-', hsn: '1508', qty: 2, price: 1120, gstPercent: 5, line: 2240, lineTax: 104.5 }
    ]
  });
});

test('Invoice for #1008 18% slab matches checkout without a coupon', () => {
  const items = [item('Packaged Tea', 140, 2, '0902')];
  assertCheckout(items, '', {
    subtotal: 280, discount: 0, tax: 50.4, cgst: 25.2, sgst: 25.2, total: 330.4
  });

  assert.deepEqual(invoice.computeInvoiceFigures({ id: 1008, items, coupon: '' }), {
    subtotal: 280,
    discount: 0,
    tax: 50.4,
    cgst: 25.2,
    sgst: 25.2,
    total: 330.4,
    rows: [
      { name: 'Packaged Tea', sku: '-', hsn: '0902', qty: 2, price: 140, gstPercent: 18, line: 280, lineTax: 50.4 }
    ]
  });
});

test('Invoice figures match checkout for HSN slabs and capped coupon discounts', () => {
  const cases = [
    { id: 1001, items: mixedSlabs, coupon: '' },
    { id: 1002, items: mixedSlabs, coupon: 'SAVE10' },
    { id: 1004, items: [item('Groundnut Oil', 1120, 2, '1508')], coupon: 'SAVE10' },
    { id: 1008, items: [item('Packaged Tea', 140, 2, '0902')], coupon: '' }
  ];

  for (const order of cases) {
    const checkout = pricing.computeTotals(order.items, order.coupon);
    const figures = invoice.computeInvoiceFigures(order);
    assert.deepEqual({
      subtotal: figures.subtotal,
      discount: figures.discount,
      tax: figures.tax,
      cgst: figures.cgst,
      sgst: figures.sgst,
      total: figures.total,
      rows: figures.rows.map((row) => ({ gstPercent: row.gstPercent, lineTax: row.lineTax }))
    }, {
      subtotal: checkout.subtotal,
      discount: checkout.discount,
      tax: checkout.tax,
      cgst: checkout.cgst,
      sgst: checkout.sgst,
      total: checkout.total,
      rows: checkout.lines.map((line) => ({ gstPercent: line.gstPercent, lineTax: line.tax }))
    }, `order #${order.id}`);
  }
});
