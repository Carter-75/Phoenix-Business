/**
 * Welcome discount rule (Carter, Dec 26, 2026): the pipeline test
 * account mattjkrl@gmail.com mints a 99% welcome code that bypasses
 * the pricing floors, on any order. Every other account mints the
 * standard 5% code with floors intact.
 *
 * Run: node --test backend/tests/welcome-discount.test.cjs
 * No database or SMTP needed: the Coupon model statics and the mail
 * transport are stubbed in-process.
 */
const test = require('node:test');
const assert = require('node:assert/strict');

// Stub the mail transport before the welcome service first sends.
const nodemailer = require('nodemailer');
const sentMail = [];
nodemailer.createTransport = () => ({
  sendMail: async (msg) => { sentMail.push(msg); return { messageId: 'test-id' }; }
});

// Stub the Coupon model persistence used by the welcome service.
const Coupon = require('../models/Coupon');
const createdCoupons = [];
Coupon.findOne = async () => null;
Coupon.create = async (doc) => { createdCoupons.push(doc); return doc; };

const { mintAndSendWelcome, welcomeOfferFor } = require('../services/welcome.service');
const { calculateProjectPrice } = require('../services/pricing.service');

function fakeUser(email) {
  return {
    _id: '507f1f77bcf86cd799439011',
    email,
    firstName: 'Test',
    welcomeEmailSentAt: null,
    welcomeCouponCode: null,
    save: async function () { return this; }
  };
}

function reset() {
  createdCoupons.length = 0;
  sentMail.length = 0;
}

test('special email is offered 99% with floor bypass', () => {
  assert.deepEqual(welcomeOfferFor({ email: 'mattjkrl@gmail.com' }), { percent: 99, bypassFloors: true });
  assert.deepEqual(welcomeOfferFor({ email: 'MattJKRL@Gmail.com' }), { percent: 99, bypassFloors: true });
  assert.deepEqual(welcomeOfferFor({ email: '  mattjkrl@gmail.com ' }), { percent: 99, bypassFloors: true });
});

test('any other email is offered the standard 5%', () => {
  assert.deepEqual(welcomeOfferFor({ email: 'someone@example.com' }), { percent: 5, bypassFloors: false });
  assert.deepEqual(welcomeOfferFor({ email: 'mattjkrl@gmail.com.evil.example' }), { percent: 5, bypassFloors: false });
  assert.deepEqual(welcomeOfferFor({}), { percent: 5, bypassFloors: false });
});

test('minting for the special email creates a 99% floor-bypassing coupon', async () => {
  reset();
  const user = fakeUser('MattJKRL@gmail.com');
  const code = await mintAndSendWelcome(user);
  assert.match(code, /^WELCOME-/);
  assert.equal(createdCoupons.length, 1);
  const coupon = createdCoupons[0];
  assert.equal(coupon.amount, 99);
  assert.equal(coupon.bypassFloors, true);
  assert.equal(coupon.type, 'percentage');
  assert.equal(coupon.appliesTo, 'both');
  assert.equal(coupon.usageLimit, 1);
  assert.equal(coupon.issuedToUserId, String(user._id));
  assert.equal(sentMail.length, 1);
  assert.match(sentMail[0].text, /99% off/);
  assert.match(sentMail[0].subject, /your 99% discount is on your account/);
  // Dec 27, 2026: the customer never sees the code. The email says the
  // discount is on the account and applies automatically instead.
  assert.ok(!sentMail[0].text.includes(code), 'welcome email must not contain the code');
  assert.match(sentMail[0].text, /applies automatically at checkout/);
});

test('minting for a normal email still creates the standard 5% coupon', async () => {
  reset();
  const user = fakeUser('customer@example.com');
  const code = await mintAndSendWelcome(user);
  assert.match(code, /^WELCOME-/);
  assert.equal(createdCoupons.length, 1);
  const coupon = createdCoupons[0];
  assert.equal(coupon.amount, 5);
  assert.equal(coupon.bypassFloors, false);
  assert.equal(sentMail.length, 1);
  assert.match(sentMail[0].text, /5% off/);
  assert.match(sentMail[0].subject, /your 5% discount is on your account/);
  assert.ok(!sentMail[0].text.includes(code), 'welcome email must not contain the code');
  assert.match(sentMail[0].text, /applies automatically at checkout/);
});

function postPromoAmounts(result) {
  return {
    setup: result.normalPrices.setupSubtotal - result.discounts.bundle.setupSavings - result.discounts.promotion.setupSavings,
    monthly: result.normalPrices.monthlySubtotal - result.discounts.bundle.monthlySavings - result.discounts.promotion.monthlySavings
  };
}

const SPECIAL_COUPON = {
  code: 'WELCOME-TEST99',
  type: 'percentage',
  amount: 99,
  appliesTo: 'both',
  bypassFloors: true,
  enabled: true,
  usageLimit: 1,
  usageCount: 0
};

test('checkout math: the 99% code with floor bypass delivers 99% off', () => {
  const result = calculateProjectPrice({ tier: 'starter' }, { coupon: { ...SPECIAL_COUPON } });
  const postPromo = postPromoAmounts(result);
  assert.equal(result.discounts.coupon.code, 'WELCOME-TEST99');
  assert.equal(result.discounts.coupon.setupSavings, Math.round(postPromo.setup * 0.99));
  assert.equal(result.discounts.coupon.monthlySavings, Math.round(postPromo.monthly * 0.99));
  assert.equal(result.finalPrices.dueToday, postPromo.setup - result.discounts.coupon.setupSavings);
  assert.equal(result.finalPrices.monthlyRecurring, postPromo.monthly - result.discounts.coupon.monthlySavings);
  // The whole point of the bypass: far below the $799 / $49 floors.
  assert.ok(result.finalPrices.dueToday < 79900, `dueToday ${result.finalPrices.dueToday} should be below the floor`);
  assert.ok(result.finalPrices.monthlyRecurring < 4900, `monthly ${result.finalPrices.monthlyRecurring} should be below the floor`);
});

test('checkout math control: 99% without floor bypass is clamped to the floors', () => {
  const result = calculateProjectPrice(
    { tier: 'starter' },
    { coupon: { ...SPECIAL_COUPON, code: 'WELCOME-NOBYPASS', bypassFloors: false } }
  );
  assert.equal(result.finalPrices.dueToday, 79900);
  assert.equal(result.finalPrices.monthlyRecurring, 4900);
});

test('checkout math control: the standard 5% welcome code behaves as before', () => {
  const coupon = { ...SPECIAL_COUPON, code: 'WELCOME-STD5', amount: 5, bypassFloors: false };
  const result = calculateProjectPrice({ tier: 'starter' }, { coupon });
  const postPromo = postPromoAmounts(result);
  assert.equal(result.discounts.coupon.setupSavings, Math.round(postPromo.setup * 0.05));
  assert.equal(result.discounts.coupon.monthlySavings, Math.round(postPromo.monthly * 0.05));
  assert.equal(result.finalPrices.dueToday, postPromo.setup - result.discounts.coupon.setupSavings);
  assert.equal(result.finalPrices.monthlyRecurring, postPromo.monthly - result.discounts.coupon.monthlySavings);
});
