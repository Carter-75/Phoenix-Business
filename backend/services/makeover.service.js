/**
 * Website Makeover: a one-time improvement pass over a website the
 * buyer already has. Flat $549, the site-wide promotion applies, no
 * subscription, no monthly fee, no commitment, no contract PDF.
 *
 * Mirrors the addon_purchase pattern: the priced snapshot is frozen on
 * a MakeoverOrder before the Stripe redirect, and the webhook claims
 * the order exactly once (pending -> paid) before any email is sent.
 */
const { applyAuthoritativeDiscount } = require('./promotion.service');

const MAKEOVER_BASE_CENTS = 54900; // $549.00
const MAKEOVER_NAME = 'Website Makeover';
const MAKEOVER_TERMS_VERSION = 'makeover-v1';

/** The one price computation every surface uses (display and charge). */
function quoteMakeover(date = new Date()) {
  const d = applyAuthoritativeDiscount(MAKEOVER_BASE_CENTS, date);
  return {
    name: MAKEOVER_NAME,
    baseCents: MAKEOVER_BASE_CENTS,
    discountPercent: d.discountPercent,
    discountCents: d.discountAmount,
    finalCents: d.finalAmount,
    promotionId: d.promotionId,
    promotionName: d.promotionName
  };
}

function createTransporter() {
  const nodemailer = require('nodemailer');
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtppro.zoho.com',
    port: parseInt(process.env.SMTP_PORT || '465'),
    secure: true,
    auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
  });
}

async function sendMailSafe(mail) {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.log('[MAKEOVER] Email credentials missing. Skipping email:', mail.subject);
    return false;
  }
  try {
    await createTransporter().sendMail(mail);
    return true;
  } catch (err) {
    console.error('[MAKEOVER] Failed to send email:', mail.subject, err.message);
    return false;
  }
}

function dollars(cents) {
  return `$${(cents / 100).toFixed(2)}`;
}

/**
 * The two emails a paid makeover sends. Kept pure (order in, mail
 * objects out) so the wording is unit-testable without a mail server.
 */
function buildPaidEmails(order) {
  const ownerEmail = process.env.EMAIL_USER;
  const ownerAlert = {
    from: `"Phoenix" <${ownerEmail}>`,
    to: ownerEmail,
    subject: `NEW Makeover order: ${order.businessName || order.customerName || order.customerEmail} [Website Makeover]`,
    text: [
      'A Website Makeover was just purchased on phoenixwebsites.ai.',
      '',
      `Buyer: ${order.customerName || ''} <${order.customerEmail}>`,
      `Business: ${order.businessName || 'Not provided'}`,
      `Website to improve: ${order.website}`,
      order.notes ? `Notes from the buyer: ${order.notes}` : 'Notes from the buyer: none',
      '',
      `List price: ${dollars(order.baseCents)}`,
      order.promoDiscountCents > 0
        ? `Promotion (${order.promotionName || 'site promotion'}, ${order.promotionDiscountPercent}% off): -${dollars(order.promoDiscountCents)}`
        : 'Promotion: none applied',
      `Paid: ${dollars(order.dueTodayCents)}`,
      '',
      'Next step: review the website and email the buyer the improvement plan before work starts.'
    ].join('\n')
  };

  const customerConfirmation = {
    from: `"Phoenix Websites AI" <${ownerEmail}>`,
    to: order.customerEmail,
    subject: 'Your Website Makeover order is confirmed [ORDER]',
    text: [
      `Hi ${order.customerName || 'there'},`,
      '',
      `Thank you for ordering the Website Makeover for ${order.website}. Your payment of ${dollars(order.dueTodayCents)} is confirmed. This is a one-time payment: there is no subscription, no monthly fee, and nothing further will be charged.`,
      '',
      'What happens next: Carter reviews your current website personally and emails you the improvement plan before any work starts, so you see exactly what will be improved. The makeover then covers the agreed improvements to your existing site: speed, phone experience, tap-to-call and contact paths, trust elements, and design polish.',
      '',
      'One request: when you email us about this order, put the word ORDER in the subject line. That keeps your project active under our client communication policy.',
      '',
      'Questions in the meantime: just reply to this email.',
      '',
      'Phoenix Websites AI',
      'hello@phoenixwebsites.ai'
    ].join('\n')
  };

  return { ownerAlert, customerConfirmation };
}

/** Atomically claim a pending order for payment. Returns the order, or null when it was already claimed. */
async function claimMakeoverOrder(Model, orderId) {
  return Model.findOneAndUpdate(
    { _id: orderId, status: 'pending' },
    { $set: { status: 'paid', paidAt: new Date() } },
    { new: true }
  );
}

/**
 * Webhook entry point for a completed makeover checkout session.
 * Claims the order once, then sends the owner alert and the customer
 * confirmation. Safe to call again for the same session: a repeat call
 * finds no pending order and sends nothing.
 */
async function applyMakeoverPurchase(session) {
  const MakeoverOrder = require('../models/MakeoverOrder');
  const orderId = session && session.metadata && session.metadata.makeoverOrderId;
  if (!orderId) throw new Error('makeover session missing makeoverOrderId metadata');

  const order = await claimMakeoverOrder(MakeoverOrder, orderId);
  if (!order) {
    console.log(`[MAKEOVER] Order ${orderId} already claimed; skipping duplicate application.`);
    return null;
  }

  const { ownerAlert, customerConfirmation } = buildPaidEmails(order);
  await sendMailSafe(ownerAlert);
  await sendMailSafe(customerConfirmation);
  console.log(`[MAKEOVER] Order ${orderId} marked paid; notifications sent.`);
  return order;
}

/**
 * POST /api/stripe/makeover-checkout
 * Signed-in buyers only (the platform checkout rule). Freezes the
 * priced snapshot on a MakeoverOrder, then opens a Stripe Checkout
 * session in payment mode (one-time charge, no subscription).
 */
const createMakeoverCheckout = async (req, res) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Sign in before checkout so your order can be saved to your account.' });

    const { website, businessName, notes, acceptedTerms } = req.body || {};
    if (acceptedTerms !== true) return res.status(400).json({ error: 'Please accept the Terms of Service and Refund Policy before checkout.' });

    const cleanWebsite = String(website || '').trim();
    if (!cleanWebsite || !/^[^\s]+\.[^\s]{2,}$/.test(cleanWebsite.replace(/^https?:\/\//i, ''))) {
      return res.status(400).json({ error: 'Enter the website address you want improved.' });
    }

    const quote = quoteMakeover();
    const MakeoverOrder = require('../models/MakeoverOrder');
    const order = await MakeoverOrder.create({
      userId: user._id,
      customerEmail: (user.email || '').toLowerCase(),
      customerName: `${user.firstName || ''} ${user.lastName || ''}`.trim(),
      businessName: String(businessName || user.businessName || '').trim(),
      website: cleanWebsite,
      notes: String(notes || '').trim().slice(0, 1000),
      baseCents: quote.baseCents,
      promotionId: quote.promotionId,
      promotionName: quote.promotionName,
      promotionDiscountPercent: quote.discountPercent,
      promoDiscountCents: quote.discountCents,
      dueTodayCents: quote.finalCents,
      termsAcceptedAt: new Date()
    });

    const baseUrl = process.env.PROD_FRONTEND_URL || 'http://localhost:4200';

    // A 100% promotion makes the order free: no Stripe session needed.
    if (quote.finalCents <= 0) {
      await claimMakeoverOrder(MakeoverOrder, order._id);
      const { ownerAlert, customerConfirmation } = buildPaidEmails(order);
      await sendMailSafe(ownerAlert);
      await sendMailSafe(customerConfirmation);
      return res.json({ url: `${baseUrl}/services/website-makeover?checkout=success`, zeroDollar: true });
    }

    const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
    const session = await stripe.checkout.sessions.create({
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: `${MAKEOVER_NAME} - One-Time Website Improvement Service`,
              description: `Improvement pass over your existing website (${cleanWebsite}). One-time payment: no subscription, no monthly fee.`,
              tax_code: 'txcd_10103100'
            },
            unit_amount: quote.finalCents
          },
          quantity: 1
        }
      ],
      mode: 'payment',
      customer_email: user.email,
      metadata: {
        purpose: 'makeover_purchase',
        makeoverOrderId: order._id.toString(),
        userId: user._id.toString(),
        termsVersion: MAKEOVER_TERMS_VERSION
      },
      success_url: `${baseUrl}/services/website-makeover?checkout=success`,
      cancel_url: `${baseUrl}/services/website-makeover?checkout=canceled`
    });

    order.stripeSessionId = session.id;
    await order.save();

    res.json({ url: session.url });
  } catch (err) {
    console.error('MAKEOVER CHECKOUT ERROR:', err);
    res.status(500).json({ error: 'Failed to create checkout session' });
  }
};

module.exports = {
  MAKEOVER_BASE_CENTS,
  MAKEOVER_NAME,
  quoteMakeover,
  buildPaidEmails,
  claimMakeoverOrder,
  applyMakeoverPurchase,
  createMakeoverCheckout
};
