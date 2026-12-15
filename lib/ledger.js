var config = require('../config');
var dates = require('./dates');

function getDefaultCreditLimit() {
  return (config.khata && config.khata.defaultCreditLimit != null)
    ? config.khata.defaultCreditLimit
    : 5000;
}

function getEffectiveCreditLimit(c) {
  return c.creditLimit != null ? Number(c.creditLimit) : getDefaultCreditLimit();
}

function toPaise(amount) {
  var n = Number(amount);
  if (!isFinite(n) || isNaN(n)) return NaN;
  return Math.round((n + (n >= 0 ? 1e-9 : -1e-9)) * 100);
}

function fromPaise(paise) {
  return Math.round(paise) / 100;
}

function computeBalancePaise(c) {
  return toPaise(c.openingBalance || 0) +
    toPaise(c.totalBilled || 0) -
    toPaise(c.totalSettled || 0);
}

function findCustomer(db, id) {
  if (!id || !db.customers) return null;
  for (var i = 0; i < db.customers.length; i++) {
    if (db.customers[i].id == id) return db.customers[i];
  }
  return null;
}

exports.findCustomer = findCustomer;

exports.listCustomers = function (db) {
  return (db.customers || []).map(function (c) {
    return {
      id: c.id,
      name: c.name,
      phone: c.phone,
      type: c.type || 'Retail',
      gstin: c.gstin || '',
      creditLimit: getEffectiveCreditLimit(c),
      openingBalance: fromPaise(toPaise(c.openingBalance || 0)),
      totalBilled: fromPaise(toPaise(c.totalBilled || 0)),
      totalSettled: fromPaise(toPaise(c.totalSettled || 0)),
      balance: fromPaise(computeBalancePaise(c))
    };
  });
};

// Called when an order is placed with paymentMode === 'khata'
exports.chargeOrderToKhata = function (db, customerId, orderTotal) {
  var c = findCustomer(db, customerId);
  if (!c) return { ok: false, error: 'Customer account not found for Khata billing' };

  var orderPaise = toPaise(orderTotal);
  if (isNaN(orderPaise) || orderPaise < 0) {
    return { ok: false, error: 'Invalid order total for Khata billing' };
  }

  var currentPaise = computeBalancePaise(c);
  var projectedPaise = currentPaise + orderPaise;
  var limit = getEffectiveCreditLimit(c);

  if (limit >= 0 && projectedPaise > toPaise(limit)) {
    return {
      ok: false,
      error: 'Khata credit limit exceeded for ' + c.name + ' (Limit: ₹' + limit + ', Projected: ₹' + fromPaise(projectedPaise).toFixed(2) + ')'
    };
  }

  c.totalBilled = fromPaise(toPaise(c.totalBilled || 0) + orderPaise);
  c.balance = fromPaise(computeBalancePaise(c));
  return { ok: true, customer: c };
};

exports.reverseOrderDebit = function (db, customerId, orderTotal) {
  var c = findCustomer(db, customerId);
  if (!c) return;
  var orderPaise = toPaise(orderTotal);
  if (isNaN(orderPaise) || orderPaise < 0) return;

  var billedPaise = Math.max(0, toPaise(c.totalBilled || 0) - orderPaise);
  c.totalBilled = fromPaise(billedPaise);
  c.balance = fromPaise(computeBalancePaise(c));
};

// Records a customer payment settling their outstanding Khata balance
exports.recordSettlement = function (db, customerId, amount, mode, note) {
  var c = findCustomer(db, customerId);
  if (!c) return { ok: false, error: 'Customer not found' };

  var trimmed = typeof amount === 'string' ? amount.trim() : amount;
  var numericAmount = trimmed === '' || trimmed == null ? NaN : Number(trimmed);
  var amountPaise = toPaise(numericAmount);

  if (isNaN(amountPaise) || amountPaise <= 0) {
    return { ok: false, error: 'Settlement amount must be greater than zero' };
  }

  // Update customer ledger totals using integer paise to avoid string concatenation or float drift
  c.totalSettled = fromPaise(toPaise(c.totalSettled || 0) + amountPaise);
  c.balance = fromPaise(computeBalancePaise(c));

  var entry = {
    id: db.nextSettlementId++,
    customerId: c.id,
    customerName: c.name,
    date: dates.today(),
    amount: fromPaise(amountPaise),
    mode: mode || 'upi',
    note: note || 'Khata settlement'
  };

  if (!db.settlements) db.settlements = [];
  db.settlements.unshift(entry);

  return {
    ok: true,
    settlement: entry,
    customer: c
  };
};
