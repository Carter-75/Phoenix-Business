const express = require('express');
const router = express.Router();
const Imap = require('imap');
const { simpleParser } = require('mailparser');
const nodemailer = require('nodemailer');
const Contract = require('../models/Contract');
const User = require('../models/user');
const { subjectWordNoticeHtml } = require('../services/policy-notice');

// Common Transporter
const getTransporter = () => {
    return nodemailer.createTransport({
        host: process.env.SMTP_HOST || 'smtppro.zoho.com',
        port: parseInt(process.env.SMTP_PORT || '465', 10),
        secure: parseInt(process.env.SMTP_PORT || '465', 10) === 465,
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS
        }
    });
};

// Shared cron authorization (same pattern as /daily-renewals below):
// Bearer token, ?key=/?secret=, x-cron-secret header, or a Vercel Cron call.
const isCronAuthorized = (req) => {
    const cronSecret = process.env.CRON_SECRET;
    const authHeader = req.headers['authorization'];
    const bearerSecret = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    const queryKey = req.query.key || req.query.secret;
    const customHeader = req.headers['x-cron-secret'];
    const isVercelCron = Boolean(req.headers['x-vercel-cron']);

    return !cronSecret ||
        (process.env.NODE_ENV !== 'production' && !cronSecret) ||
        bearerSecret === cronSecret ||
        queryKey === cronSecret ||
        customHeader === cronSecret ||
        (isVercelCron && (!cronSecret || bearerSecret === cronSecret));
};

// @route   GET /api/cron/policy-enforcement
// @desc    Client Communication Policy enforcement sweep: processes warning
//          windows whose 5-day deadline has passed (archive, cancel, refund,
//          review annotation). Gated by POLICY_ENFORCEMENT_MODE, which
//          defaults to 'live' (ships active); set it to 'dry-run' to rehearse
//          (records would_warn/would_execute history only, no side effects).
//          NOTE: both Vercel cron slots in vercel.json are already used
//          (check-refunds, daily-renewals), so instead of a third cron the
//          sweep also runs daily inside the /daily-renewals job below.
//          This endpoint remains available as a manual trigger.
router.get('/policy-enforcement', async (req, res) => {
    if (!isCronAuthorized(req)) {
        console.warn('[CRON] Unauthorized policy-enforcement invocation attempt.');
        return res.status(401).json({ error: 'Unauthorized cron invocation.' });
    }

    console.log('[CRON] Running Client Communication Policy enforcement sweep...');
    try {
        const { runEnforcementSweep } = require('../services/policy-enforcement.service');
        const summary = await runEnforcementSweep();
        res.json({
            message: `Policy enforcement sweep finished (${summary.mode}). Processed ${summary.processed} expired warning(s).`,
            mode: summary.mode,
            processed: summary.processed,
            results: summary.results
        });
    } catch (err) {
        console.error('[CRON] Policy enforcement sweep error:', err);
        res.status(500).json({ error: err.message });
    }
});

// @route   GET /api/cron/check-refunds
// @desc    Triggered by Vercel Cron every 5 mins. Connects to IMAP, sends SMS, exits.
router.get('/check-refunds', async (req, res) => {
    console.log('[CRON] Starting IMAP check for Refund Requests...');
    
    // In Vercel, we need to return a response so the cron doesn't timeout immediately,
    // but the background process might be killed. We will await the IMAP logic.
    
    const EMAIL_USER = process.env.PARTNERSHIP_EMAIL || process.env.EMAIL_USER;
    const EMAIL_PASS = process.env.PARTNERSHIP_PASS || process.env.EMAIL_PASS;
    const IMAP_HOST = process.env.IMAP_HOST;
    const IMAP_PORT = parseInt(process.env.IMAP_PORT || '993', 10);
    const SMS_EMAIL = `${process.env.ADMIN_PHONE_NUMBER}@${process.env.ADMIN_SMS_GATEWAY}`;

    if (!IMAP_HOST || !EMAIL_USER || !EMAIL_PASS || !process.env.ADMIN_PHONE_NUMBER) {
        return res.status(500).json({ error: 'Missing IMAP or SMS env vars' });
    }

    const imap = new Imap({
        user: EMAIL_USER,
        password: EMAIL_PASS,
        host: IMAP_HOST,
        port: IMAP_PORT,
        tls: true,
        tlsOptions: { rejectUnauthorized: false },
        authTimeout: 5000,
        connTimeout: 10000
    });

    return new Promise((resolve, reject) => {
        let hasResponded = false;
        
        const finish = (status, msg) => {
            if (!hasResponded) {
                hasResponded = true;
                imap.end();
                res.status(status).json({ message: msg });
                resolve();
            }
        };

        imap.once('ready', () => {
            imap.openBox('INBOX', false, (err, box) => {
                if (err) return finish(500, `Box error: ${err.message}`);
                
                imap.search(['UNSEEN', ['SUBJECT', 'Refund Request']], (err, results) => {
                    if (err) return finish(500, `Search error: ${err.message}`);
                    
                    if (!results || results.length === 0) {
                        return finish(200, 'No new refund requests found.');
                    }

                    console.log(`[CRON] Found ${results.length} new refund requests.`);
                    const f = imap.fetch(results, { bodies: '' });
                    
                    let processedCount = 0;
                    
                    f.on('message', (msg, seqno) => {
                        let rawMail = '';
                        msg.on('body', (stream) => {
                            stream.on('data', chunk => rawMail += chunk.toString('utf8'));
                        });

                        msg.once('end', () => {
                            simpleParser(rawMail, async (err, parsed) => {
                                if (err) {
                                    console.error('Parse error:', err);
                                    processedCount++;
                                    if (processedCount === results.length) finish(200, 'Processed with some parse errors');
                                    return;
                                }

                                const sender = parsed.from.text;
                                const snippet = parsed.text ? parsed.text.substring(0, 100) : 'No content';
                                
                                try {
                                    await getTransporter().sendMail({
                                        from: `"${process.env.EMAIL_USER}" <${process.env.EMAIL_USER}>`,
                                        to: SMS_EMAIL,
                                        subject: 'Phoenix Alert',
                                        text: `URGENT: Refund Request from ${sender}.\n\nPreview: ${snippet}...`
                                    });
                                    console.log(`[CRON] Sent SMS alert for: ${sender}`);
                                    
                                    // Mark as Seen
                                    imap.addFlags(results, ['\\Seen'], (err) => {
                                        if (err) console.error('Flag error:', err);
                                    });
                                } catch (smsErr) {
                                    console.error('SMS send error:', smsErr);
                                }

                                processedCount++;
                                if (processedCount === results.length) {
                                    finish(200, `Successfully processed ${results.length} request(s).`);
                                }
                            });
                        });
                    });

                    f.once('error', (err) => {
                        finish(500, `Fetch error: ${err.message}`);
                    });
                });
            });
        });

        const timeoutId = setTimeout(() => {
            finish(504, 'IMAP connection timed out (9s)');
        }, 9000);

        imap.once('error', (err) => {
            clearTimeout(timeoutId);
            console.error('IMAP connection error:', err);
            finish(500, `IMAP connection error: ${err.message}`);
        });

        imap.connect();
    });
});

// @route   GET /api/cron/daily-renewals
// @desc    Triggered by Vercel Cron or external scheduler every day at 8:00 AM UTC
router.get('/daily-renewals', async (req, res) => {
    // 1. Authorize Cron Invocation
    const cronSecret = process.env.CRON_SECRET;
    const authHeader = req.headers['authorization'];
    const bearerSecret = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    const queryKey = req.query.key || req.query.secret;
    const customHeader = req.headers['x-cron-secret'];
    const isVercelCron = Boolean(req.headers['x-vercel-cron']);

    const isAuthorized = !cronSecret ||
        (process.env.NODE_ENV !== 'production' && !cronSecret) ||
        bearerSecret === cronSecret ||
        queryKey === cronSecret ||
        customHeader === cronSecret ||
        (isVercelCron && (!cronSecret || bearerSecret === cronSecret));

    if (!isAuthorized) {
        console.warn('[CRON] Unauthorized daily-renewals invocation attempt.');
        return res.status(401).json({ error: 'Unauthorized cron invocation.' });
    }

    console.log('[CRON] Running daily cron job for contract renewals and review requests...');
    try {
        // 1a. GOOGLE REVIEWS CACHE (keeps the website reviews page merged
        // with Google; no-op until the Places API key is configured)
        try {
            const googleReviews = require('../services/google-reviews.service');
            await googleReviews.refreshIfStale();
        } catch (gErr) {
            console.error('[CRON] Google reviews refresh failed:', gErr.message);
        }

        // 1b. GROUP BUY DEADLINE SWEEP (no third cron slot exists, so it
        // rides here: missed deadlines, stalled fills, expired fix windows)
        try {
            const { sweepDeadlines } = require('../services/group-buy.service');
            const gb = await sweepDeadlines();
            console.log('[CRON] Group buy sweep:', JSON.stringify(gb));
        } catch (gbErr) {
            console.error('[CRON] Group buy sweep failed:', gbErr.message);
        }

        // 2. PRODUCTION CONTRACT LIFECYCLE STATUTORY RENEWALS (Wis. Stat. § 134.49)
        const { processDailyRenewals } = require('../services/renewal-scheduler.service');
        const referenceDate = req.query.date ? new Date(req.query.date) : new Date();
        const renewalResults = await processDailyRenewals({ referenceDate });

        // 3. LEGACY CONTRACT RENEWAL NOTICE FALLBACK
        const transporter = getTransporter();
        const today = new Date(referenceDate);
        const targetDate = new Date(today);
        targetDate.setDate(targetDate.getDate() + 60);
        
        const startOfDay = new Date(targetDate.setHours(0, 0, 0, 0));
        const endOfDay = new Date(targetDate.setHours(23, 59, 59, 999));

        const expiringContracts = await Contract.find({
            status: 'active',
            expiresAt: {
                $gte: startOfDay,
                $lte: endOfDay
            }
        }).populate('userId');

        let legacyRenewalEmailsSent = 0;
        for (const contract of expiringContracts) {
            if (contract.userId && contract.userId.email && !contract.reviewEmailSent) {
                // If this contract is already tracked in ContractLifecycle, do not send duplicate
                const ContractLifecycle = require('../models/ContractLifecycle');
                const isTracked = await ContractLifecycle.findOne({ userId: contract.userId._id, contractStatus: 'ACTIVE' });
                if (!isTracked) {
                    const mailOptions = {
                        from: `"Phoenix Websites AI" <${process.env.EMAIL_USER}>`,
                        to: contract.userId.email,
                        subject: 'Notice: Your Annual Service Agreement will Auto-Renew in 60 Days',
                        html: `
                            <div style="font-family: sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: auto; border: 1px solid #eee; padding: 20px; border-radius: 10px;">
                                <h2 style="color: #ea580c;">Notice of Contract Auto-Renewal</h2>
                                <p>Hi ${contract.userId.firstName || contract.userId.name || 'there'},</p>
                                <p>This is a formal statutory reminder that your 12-month service agreement for the <b>${contract.contractType}</b> plan is set to automatically renew in 60 days.</p>
                                <p><strong>Notice Period (Wis. Stat. § 134.49):</strong> If you do not wish to renew, you may decline renewal by sending written notice to hello@phoenixwebsites.ai at least 30 days prior to expiration.</p>
                                ${subjectWordNoticeHtml('ORDER')}
                            </div>
                        `
                    };
                    await transporter.sendMail(mailOptions);
                    legacyRenewalEmailsSent++;
                }
            }
        }


        // 2. REVIEW REQUESTS
        const reviewContracts = await Contract.find({
            status: 'active',
            reviewEmailSent: false,
            reviewToken: { $exists: true, $ne: null }
        }).populate('userId');

        let reviewEmailsSent = 0;

        for (const contract of reviewContracts) {
            if (!contract.userId || !contract.userId.email || !contract.acceptedAt) continue;

            const daysSinceAccepted = Math.floor((new Date() - new Date(contract.acceptedAt)) / (1000 * 60 * 60 * 24));
            
            let waitDays = 35; // Default 5 weeks
            if (contract.tier === 'simple') waitDays = 21; // 3 weeks
            else if (contract.tier === 'essential') waitDays = 28; // 4 weeks
            else if (contract.tier === 'professional') waitDays = 35; // 5 weeks
            else if (contract.tier === 'enterprise') waitDays = 35; // 5 weeks (default)

            if (daysSinceAccepted >= waitDays) {
                // Using hardcoded base URL as requested: phoenixwebsites.ai
                const reviewUrl = `https://phoenixwebsites.ai/leave-review/${contract.reviewToken}`;
                const mailOptions = {
                    from: `"Carter Moyer" <${process.env.EMAIL_USER}>`,
                    to: contract.userId.email,
                    subject: 'How did we do? Rate your Phoenix website!',
                    html: `
                        <div style="font-family: sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: auto; border: 1px solid #eee; padding: 20px; border-radius: 10px;">
                            <h2 style="color: #ea580c;">We'd Love Your Feedback!</h2>
                            <p>Hi ${contract.userId.firstName || contract.userId.name || 'there'},</p>
                            <p>It's been a few weeks since we kicked off your <b>${contract.projectName || contract.contractType}</b> project, and we want to know how things are going.</p>
                            <p>Your feedback is incredibly important to us and helps us improve our services.</p>
                            <p>Please take 60 seconds to rate your experience by clicking the secure link below. You write your review on our site and we walk you through posting it on Google. It then shows on our reviews page automatically.</p>
                            <div style="text-align: center; margin: 30px 0;">
                                <a href="${reviewUrl}" style="background-color: #ea580c; color: #ffffff; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: bold; font-size: 16px; display: inline-block;">Leave a Quick Review</a>
                            </div>
                            <p style="text-align: center;">In a hurry? <a href="${require('../services/google-reviews.service').getReviewUrl()}" style="color: #ea580c; font-weight: bold;">Review us directly on Google</a> instead. Either way, it appears on our reviews page automatically.</p>
                            <p>Thank you for choosing Phoenix!</p>
                            ${subjectWordNoticeHtml('ORDER')}
                            <br><br>
                            ${process.env.EMAIL_SIGNATURE || ''}
                        </div>
                    `
                };

                await transporter.sendMail(mailOptions);
                console.log(`[CRON] Sent review request notice to ${contract.userId.email}`);
                
                contract.reviewEmailSent = true;
                await contract.save();
                reviewEmailsSent++;
            }
        }

        // 3. CLEAN EXPIRED RESERVATIONS (merged — was a separate cron)
        let cleanedReservations = 0;
        try {
            const inventory = require('../services/inventory.service');
            cleanedReservations = await inventory.cleanExpiredReservations();
        } catch (cleanErr) {
            console.error('[CRON] Clean reservations sub-task error:', cleanErr.message);
        }

        // 4. CLIENT COMMUNICATION POLICY ENFORCEMENT SWEEP (merged: no third
        // Vercel cron slot exists, so the sweep rides this daily job; the
        // standalone /api/cron/policy-enforcement endpoint above stays as a
        // manual trigger). Runs in its own try/catch: a sweep failure must
        // never break renewals. The sweep itself respects the
        // POLICY_ENFORCEMENT_MODE gate (ships live; 'dry-run' only when set).
        let policySweepSummary = null;
        try {
            const { runEnforcementSweep } = require('../services/policy-enforcement.service');
            policySweepSummary = await runEnforcementSweep();
            console.log(`[CRON] Policy enforcement sweep (${policySweepSummary.mode}) processed ${policySweepSummary.processed} expired warning(s).`);
        } catch (sweepErr) {
            console.error('[CRON] Policy enforcement sweep sub-task error:', sweepErr.message);
        }

        const renewalEmailsSent = legacyRenewalEmailsSent + (renewalResults && renewalResults.remindersSent ? renewalResults.remindersSent : 0);
        res.json({
            message: `Renewal cron finished. Sent ${renewalEmailsSent} renewal emails, ${reviewEmailsSent} review emails, cleaned ${cleanedReservations} expired reservations. Policy sweep: ${policySweepSummary ? `processed ${policySweepSummary.processed} expired warning(s) (${policySweepSummary.mode})` : 'failed (see logs)'}.`,
            policySweep: policySweepSummary ? { mode: policySweepSummary.mode, processed: policySweepSummary.processed } : null
        });
    } catch (err) {
        console.error('Error in daily contract renewal cron:', err);
        res.status(500).json({ error: err.message });
    }
});

/**
 * GET /api/cron/clean-reservations
 * Cleans expired checkout reservations. Run every 5 minutes.
 */
router.get('/clean-reservations', async (req, res) => {
    try {
        const inventory = require('../services/inventory.service');
        const cleaned = await inventory.cleanExpiredReservations();
        res.json({ message: `Cleaned ${cleaned} expired reservations.` });
    } catch (err) {
        console.error('[CRON] Clean reservations error:', err.message);
        res.status(500).json({ error: err.message });
    }
});

/**
 * GET /api/cron/referral-payouts
 * Retries earned referral payouts that are waiting on bank onboarding,
 * on funding (a top-up landing), or that failed under the attempt cap.
 * Run daily.
 */
router.get('/referral-payouts', async (req, res) => {
    try {
        const referral = require('../services/referral.service');
        const summary = await referral.sweepPendingPayouts();
        console.log('[CRON] Referral payout sweep:', JSON.stringify(summary));
        res.json({ ok: true, ...summary });
    } catch (err) {
        console.error('[CRON] Referral payout sweep error:', err.message);
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
