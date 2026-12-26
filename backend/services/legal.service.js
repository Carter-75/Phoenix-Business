const PDFDocument = require('pdfkit');

/**
 * Service to manage legal policy text and generate merged PDFs for contracts
 */
const getDynamicPolicies = (contractData = {}) => {
    const { tier = 'unknown', setupFee = 0, monthlyFee = 0 } = contractData;
    const currentDate = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

    let commitmentText = '';
    if (tier === 'simple') {
        commitmentText = `- Starter Launch Website: You agree to a one-time setup fee of $${(setupFee / 100).toFixed(2)} and recurring monthly payments of $${(monthlyFee / 100).toFixed(2)}. The first monthly payment is due after the 30-day subscription trial. The setup fee is due at checkout. The twelve-month commitment, renewal, cancellation, and separate website buyout provisions below apply.`;
    } else {
        commitmentText = `- Subscription Service: This subscription requires a mandatory minimum commitment of twelve (12) consecutive months. You have agreed to a $${(setupFee / 100).toFixed(2)} setup fee and $${(monthlyFee / 100).toFixed(2)} monthly payments. The setup fee is due at checkout. Monthly billing starts after the 30-day subscription trial.\n- Price Lock Guarantee: Your monthly subscription price for this specific website project is permanently locked in for the lifetime of your continuous subscription. Even if our public rates increase in the future, your monthly fee for this project will never go up. Note that this guarantee applies strictly on a per-project basis; any additional websites or distinct projects you commission from Phoenix will be subject to the pricing and a separate contract applicable at that time.`;
    }

    // Client Communication Policy: identical clause in the Terms of Service
    // and the Refund Policy (and mirrored on the public legal pages) so the
    // PDFs and the website always agree.
    const clientCommunicationPolicy = (sectionNumber) => `
${sectionNumber}. Client Communication Policy
Subject-Line Words: To make sure your messages reach the right workflow and are read, every email you send to Phoenix Websites AI must include one of the following words as a standalone word anywhere in the subject line: NEW (a new inquiry), OUTREACH (a reply to our outreach), or ORDER (a message about your order or project). All other subject text is welcome; the word simply has to be present. Email that does not include one of these subject words may not be routed to our team and may not be read.
Warning and 5-Day Response Window: If communication about your project breaks down under this policy, we will send a warning email to your registered email address explaining what happened. You will have five (5) days from that warning to reply with ORDER in the subject line to keep or restart your project.
Archiving, Cancellation, and Refund: If we do not receive a reply with ORDER in the subject line within the 5-day window, your project will be archived (your project data is retained and is not permanently deleted), your subscription will be cancelled, and a refund will be issued automatically for the amounts you have paid, minus a startup fee equal to the lesser of $100.00 or 50% of the total amount you have actually paid. The startup fee covers setup and administrative costs already incurred on your project, including account provisioning, project scaffolding, and onboarding work performed before the cancellation. If you have paid nothing, no startup fee applies and no refund is due.
Reviews: Nothing in this policy prohibits, restricts, or penalizes honest reviews. If you leave a review on phoenixwebsites.ai, it will remain public and searchable even if your project is archived under this policy. If your project is archived, a short factual note will be added to your review stating that the project was archived under this communication policy after a 5-day notice went unanswered, and the review will no longer be counted in our displayed rating totals and averages.
Scope: This communication policy applies to paid engagements; free or promotional orders are exempt.`;

    return {
        TERMS_OF_SERVICE: `
TERMS OF SERVICE
Last Updated: ${currentDate}

1. The Agreement
By engaging with Phoenix Websites AI ("we", "us", "our"), you agree to enter into a legally binding service agreement. These terms apply to all clients, visitors, and users of our digital infrastructure and software engineering services.

2. Contractual Commitment & Two-Component Architecture
Unless otherwise agreed in a separate signed master statement of work, all website platform tiers require a mandatory minimum commitment of twelve (12) consecutive months. Every engagement consists of two distinct components: an initial one-time development and setup fee due at checkout, and ongoing monthly managed cloud care and hosting starting approximately thirty (30) days post-purchase via Stripe deferred subscription trial.
${commitmentText}

3. Automatic Renewal & Statutory Notice Window (Wis. Stat. § 134.49 Compliance)
To prevent disruption of mission-critical business websites, subscriptions automatically renew for successive twelve (12) month periods upon expiration of the initial term.
In compliance with Wisconsin business contract standards (Wis. Stat. § 134.49(3) & (4)), Phoenix Websites AI delivers written statutory reminder notifications via electronic mail to the client's registered email address between fifteen (15) and sixty (60) days prior to the non-renewal notice deadline. To decline renewal, the client must submit notice of non-renewal at least thirty (30) days prior to the annual expiration date via the authenticated client portal or by emailing hello@phoenixwebsites.ai. Upon timely non-renewal, all services remain 100% active through the final day of the current term, terminating automatically with zero ($0) early-termination liquidated damages or cancellation penalties.
Late Notice of Non-Renewal: If notice of non-renewal is submitted later than thirty (30) days prior to the annual expiration date, later notice also adds a charge of 50% of the next 12-month term.

4. Early Termination & Stipulated Liquidated Damages (Wassenaar v. Panos Standard)
In the event of an early termination of the 12-month commitment initiated by the client prior to the standard notice window, the client shall be responsible for early-termination liquidated damages equal to 50% of the remaining monthly retainer fees through the end of the current commitment term.
Pursuant to the Wisconsin Supreme Court reasonableness standard in Wassenaar v. Panos, 111 Wis. 2d 518, 331 N.W.2d 326 (1983), the parties expressly agree that Phoenix heavily discounts upfront custom engineering based on the client's 12-month commitment; early termination causes immediate compensatory harm through unrecovered upfront engineering labor amortization, reserved edge-infrastructure capacity, and onboarding overhead; and the 50% formula reasonably forecasts actual compensatory damages by deducting the estimated 50% in variable ongoing fulfillment and server bandwidth costs avoided by Phoenix upon cancellation. The parties agree this sum is a reasonable forecast of just compensation and not a penalty.

5. Website Source Code Buyout Option & IP Transfer
The client may at any time voluntarily elect a permanent Website Source Code Buyout. The Buyout Fee is exactly 50% of the original one-time setup fee. The parties agree that this fee is separate and independent consideration for the permanent purchase, copyright assignment, and transfer of the uncompiled source code, database schemas, and bespoke assets, and for the permanent deactivation of automated licensing checks—not liquidated damages or a cancellation penalty. Upon payment, full intellectual property rights and deployment independence are irreversibly transferred to the client.

6. Payment, Delinquency Charges & Consumer Disclosures
All payments are processed via Stripe. Overdue balances following a 10-day cure period accrue:
- Commercial / Business Accounts: Monthly late finance charge of 1.5% per month (18% per annum) or a $25 administrative delinquency fee, whichever is greater, not to exceed the maximum permitted by Wisconsin law (Wis. Stat. § 138.05).
- Consumer Accounts: For transactions entered into by an individual primarily for personal, family, or household purposes governed by the Wisconsin Consumer Act (Wis. Stat. § 422.203 & DFI guidelines), delinquency charges are strictly limited to the statutory maximum of the lesser of $10.00 or 1% of the unpaid installment per month (12% per annum).

7. Payment Disputes & Chargeback Cost Recovery
In the event of an improper, bad-faith, or fraudulent chargeback filed for services properly performed under this Agreement, the client shall remain fully liable for the outstanding balance plus the actual third-party payment network dispute processing fee assessed by Stripe ($15.00) and substantiated administrative recovery costs. Legitimate statutory dispute rights are unaffected.

8. Collection Costs & Reasonable Attorney Fees
For commercial accounts, in the event of a material payment default requiring referral to third-party collection agencies or legal enforcement, the client agrees to pay all reasonable collection agency commissions, court costs, and reasonable attorney fees incurred by Phoenix Websites AI in enforcing this Agreement.

9. Service Scope & Optional Support Add-On Lifecycle
The base monthly managed cloud care fee includes cloud edge hosting, SSL certificates, automated daily snapshots, uptime monitoring, and base tier maintenance. Optional support duration add-ons (6, 12, or 24 months) provide priority ticket triage, multi-browser compatibility patching, dependency vulnerability updates, and minor update request allocations (up to 1.5 engineering hours per request; expiring monthly with zero rollover). Optional support does not automatically renew and concludes strictly at the end of its contracted duration, at which time monthly support billing ceases in Stripe without affecting the underlying base website agreement.
For clients selecting 24-Month Architecture Assurance: if the base website agreement renews at Month 12, support continues seamlessly in hosted mode into Year 2. If the client submits a timely non-renewal of the base website at Month 12, Phoenix cloud hosting terminates with zero continuing hosting charges, and the remaining 12 months of support automatically transition into Self-Hosted / Transition Support for Months 13–24 at the client's contracted locked monthly rate. Self-hosted transition support covers source-code bug fixes, dependency updates, security patches, deployment troubleshooting on client infrastructure, and 6 minor requests per month. Normal contract completion includes delivery of compiled production runtime assets under a non-exclusive deployment license; transfer of the uncompiled source code repository and complete intellectual property assignment remains governed exclusively by the optional 50% setup Buyout Fee under Section 5. Early termination of support creates a liquidated damages obligation of 50% of the remaining monthly support commitment fees under Wassenaar v. Panos, calculated strictly separate from base website damages.

10. Limitation of Liability
IN NO EVENT SHALL PHOENIX WEBSITES AI BE LIABLE FOR ANY INDIRECT, CONSEQUENTIAL, INCIDENTAL, SPECIAL, OR PUNITIVE DAMAGES ARISING OUT OF OR RELATED TO THIS AGREEMENT. TOTAL AGGREGATE LIABILITY SHALL BE STRICTLY LIMITED TO THE TOTAL AMOUNT PAID BY CLIENT TO PHOENIX IN THE THREE (3) MONTHS PRECEDING THE CLAIM.

11. Governing Law & Venue
This agreement is governed by the laws of the State of Wisconsin. Exclusive jurisdiction lies in the state and federal courts located in Wisconsin.
${clientCommunicationPolicy(12)}

13. Group Buys and Event Emails
Phoenix Websites AI occasionally runs group buys: a small number of customers join to unlock a group discount, and nobody is charged unless the group reaches its stated size by its stated deadline, exactly as described on the group buy page at the time of joining. A group buy sells a discount only; it does not include a website by itself. By creating an account and accepting these Terms, you agree to receive occasional group buy and event announcement emails from us. You may stop those announcement emails at any time by replying to any announcement with the word UNSUBSCRIBE, or by using the unsubscribe link included in every announcement email. Unsubscribing stops announcement emails only; transactional emails about your orders, account, and this policy will still be sent.

14. Your Google Business Profile
Your Google Business Profile is yours: you own it, you control it, and you stay in charge of it, including your business details, hours, and photos. Where your website shows Google reviews, those reviews come from your Google Business Profile. Phoenix Websites AI sets up everything on the website side, including connecting your website to your profile so your reviews can appear on your site. Google requires the business owner to verify the profile before it goes public, and Google only allows the business owner to complete that verification (usually a short video recorded on the owner's phone at the business). Because of Google's rule, completing verification is your responsibility; Phoenix Websites AI cannot complete it for you. A step by step verification guide is included in the emails you receive from us. Once your profile is verified, your Google reviews appear on your website automatically. Until then, the Google reviews section of your website stays in an under construction state. An unverified profile does not affect the rest of your website or any other part of your service.
        `,
        PRIVACY_POLICY: `
PRIVACY POLICY
Last Updated: ${currentDate}

1. Information We Collect
We collect information that you provide directly to us, such as when you request a free guide, inquire about services, or create an account. This may include:
- Name and contact information (email address)
- Business details (business name, project requirements)
- Payment information (processed securely via Stripe)
- If you link a bank account to receive referral payouts, your bank and identity details are collected directly by Stripe during its hosted payout setup; Phoenix never receives or stores your bank account numbers
- Communications you send to us

2. Legal Basis for Processing
Under GDPR and other relevant privacy standards, our legal basis for collecting and processing B2B data (including cold outreach) is "Legitimate Interest". We process data to offer relevant digital infrastructure services to professional entities.

3. How We Use Your Data
Phoenix uses the collected data for various purposes:
- To provide and maintain our services
- To send requested resources (e.g., AI Implementation Guides)
- To process payments and subscriptions
- To pay referral rewards to your linked bank account
- To communicate about project updates or technical roadmaps
- To monitor service usage and performance

4. Data Security
We implement industry-standard security measures to protect your personal data. However, no method of transmission over the Internet or electronic storage is 100% secure. We utilize encrypted connections (SSL) and secure third-party processors like Stripe and MongoDB Atlas to ensure maximum protection.

5. Your Rights
You have the right to access, correct, or delete your personal information at any time. You can unsubscribe from our automated outreach via the link in our emails or by contacting us directly.

6. Cookies & Tracking
We use cookies, web beacons, and similar tracking technologies to track activity on our platform, analyze usage patterns, and improve the user experience. You can instruct your browser to refuse all cookies, but some parts of our service may not function properly without them.

7. Third-Party Sharing
We do not sell your personal data. We only share your data with trusted third-party service providers who assist us in operating our infrastructure (e.g., Vercel, MongoDB Atlas, Stripe). These third parties have access to your personal data only to perform these tasks on our behalf and are obligated not to disclose or use it for any other purpose. We may also disclose your information if legally required to do so by a valid subpoena or court order.

8. Data Retention
We will retain your personal information only for as long as is necessary for the purposes set out in this Privacy Policy, including to comply with our legal, tax, or accounting obligations, resolve disputes, and enforce our legal agreements.
        `,
        REFUND_POLICY: `
REFUND POLICY
Last Updated: ${currentDate}

1. General Policy
We maintain a strict no-refund policy for all payments made due to the high-resource intensity of our initial setup and dedicated reservation of capacity. There are two exceptions: (a) complete failure to deliver the agreed core service, and (b) the Client Communication Policy in Section 7 of this policy, under which a project archived after the 5-day warning window passes without a reply carrying the required subject word is refunded for the amounts paid, minus a startup fee equal to the lesser of $100.00 or 50% of the total amount actually paid.

2. Why we don't refund
Engineering resources are immediately allocated upon subscription, including edge-network slots and isolated LLM data pipelines.

3. Setup Fees
All initial setup and startup fees are non-refundable, subject to the exceptions in Section 1 (complete failure to deliver the agreed core service, and the Client Communication Policy refund in Section 7). Refund requests must be sent to hello@phoenixwebsites.ai with the subject line "Refund Request".

4. Trial Periods
The 30-day subscription trial delays the first monthly payment. It does not waive the 12-month commitment, setup fee, or cancellation terms in the service agreement.

5. Cancellation vs. Refund
Cancellation and non-renewal follow the 60-to-30-day notice window and statutory standards in the service agreement (Wis. Stat. § 134.49). A cancellation request does not automatically remove unpaid fees or entitle you to a refund of past payments.

6. Chargebacks & Disputes
If an improper chargeback is initiated, client remains liable for the balance, the actual third-party $15.00 dispute processing fee, and legal collection costs. Unpaid commercial balances accrue interest at 1.5%/month under Wis. Stat. § 138.05; consumer accounts are capped at $10 or 1%/month under Wis. Stat. § 422.203.
${clientCommunicationPolicy(7)}
        `
    };

    // Data Services Addendum — only included for data-inclusive tiers
    const dataServiceTiers = ['data'];
    if (dataServiceTiers.includes(tier)) {
        policies.DATA_SERVICES_AGREEMENT = `
DATA SERVICES AGREEMENT
Last Updated: ${currentDate}

1. Service Description
Phoenix ("we", "us") provides access to AI-enriched data records sourced from publicly available government databases, including but not limited to: municipal building permit databases, SAM.gov federal contract awards, state secretary of state filings, and other public records accessible under the Freedom of Information Act (FOIA) and equivalent state transparency laws. 

2. Data Source Legality
All data ingested by the Phoenix Data Intelligence pipeline is sourced exclusively from public records that are freely available without copyright restriction. We do not scrape, harvest, or otherwise collect any data protected by copyright, paywall, terms of service restriction, or privacy regulation (GDPR, CCPA, etc.). Raw source data is uncopyrighted government work product.

3. AI Processing & Accuracy Disclaimer
Records are processed by artificial intelligence (specifically, OpenAI GPT-4o models) and may contain errors, hallucinations, or incomplete data. Phoenix does not guarantee the accuracy, completeness, timeliness, or correctness of any individual data record. Clients are solely responsible for independently verifying any information before taking business action based on enriched data.

4. Permitted Use
Data accessed through Phoenix Data Intelligence may be used for:
- Internal business purposes and market research
- Lead generation and outreach campaigns
- Strategic planning and competitive analysis

Data may NOT be used for:
- Bulk resale or redistribution of raw data records
- Harassment, discrimination, stalking, or any unlawful purpose
- Circumvention of any law, regulation, or third-party terms of service

5. Payment & Refund Policy
- Plan: Data Intelligence ($149 — AI-enriched public records with full contact info, budgets, and AI summaries. Buy again anytime for fresh data.)
- Payment Type: ONE-TIME PURCHASE via Stripe.
- ALL DATA INTELLIGENCE PURCHASES ARE FINAL AND NON-REFUNDABLE. By completing payment, you acknowledge that you are purchasing immediate access to digital data services and expressly waive any right to a refund, chargeback, or credit.
- Chargebacks: Filing a chargeback on a completed data purchase constitutes a breach of this agreement and may result in immediate termination of access and collection action.

6. Delivery & Access
- Upon successful payment, access to your purchased data tier is activated immediately.
- You will receive a confirmation email with your purchase receipt and a link to your data portal.
- Data access is perpetual for the records delivered during your active access period.

7. Privacy & Security
- We do not share your enriched data with other clients or third parties.
- Aggregated, anonymized usage statistics may be used for internal analytics.

8. Intellectual Property
- You retain ownership of any insights, reports, or derivative works you create from enriched data.
- Phoenix retains ownership of the pipeline, algorithms, AI processing logic, and platform infrastructure.
- The raw source data (government records) is public domain and not owned by either party.

9. Limitation of Liability
Phoenix's total aggregate liability under this Data Services Agreement is strictly limited to the total amount paid by the client for the specific data purchase giving rise to the claim.

10. Governing Law
This agreement is governed by the laws of the State of Wisconsin.
        `;
    }

    return policies;
};

/**
 * Generates a merged PDF buffer of all legal policies
 * @returns {Promise<Buffer>}
 */
const generateMergedLegalPDF = async (contractData = {}) => {
    return new Promise((resolve, reject) => {
        const doc = new PDFDocument({ margin: 50 });
        let buffers = [];
        
        doc.on('data', buffers.push.bind(buffers));
        doc.on('end', () => {
            resolve(Buffer.concat(buffers));
        });

        // Title Page
        doc.fontSize(24).text('PHOENIX DIGITAL INFRASTRUCTURE', { align: 'center' });
        doc.moveDown();
        doc.fontSize(18).text('Master Service Agreement & Legal Policies', { align: 'center' });
        doc.moveDown(2);
        doc.fontSize(12).text(`Generated for contract on: ${new Date().toLocaleDateString()}`, { align: 'center' });
        
        doc.addPage();

        const policies = getDynamicPolicies(contractData);

        // Policies
        Object.keys(policies).forEach((key, index) => {
            const content = policies[key];
            const title = key.replace(/_/g, ' ');
            
            doc.fontSize(16).text(title, { underline: true });
            doc.moveDown();
            doc.fontSize(10).text(content.trim(), {
                lineGap: 5,
                paragraphGap: 10,
                align: 'justify'
            });
            
            if (index < Object.keys(policies).length - 1) {
                doc.addPage();
            }
        });

        doc.end();
    });
};

module.exports = {
    generateMergedLegalPDF,
    getDynamicPolicies,
    // Canonical account terms version. Bump when the Terms change in a
    // way account holders must re-accept. 2026.6 added section 13
    // (Group Buys and Event Emails). 2026.7 added the late
    // non-renewal charge in section 3 (later notice adds 50% of the
    // next 12-month term). 2026.8 added section 14 (Your Google
    // Business Profile).
    ACCOUNT_TERMS_VERSION: '2026.8'
};
