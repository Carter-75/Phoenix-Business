/**
 * Shared Google Business Profile guide for client-facing email.
 *
 * Every website client receives this guide twice: in the purchase
 * confirmation email (order-email.service.js, the first email a new
 * client receives, with their signed agreement attached) and again in
 * the website launch email (support-email.service.js), which is the
 * moment the step actually needs doing. The same ownership and
 * verification terms live in the agreement itself (Terms of Service
 * section 14 in legal.service.js) and on the public Terms page
 * (section 16), so the email, the signed terms, and the site agree.
 *
 * The rule behind the guide: a Google Business Profile belongs to the
 * client, and Google only allows the business owner to verify it
 * (usually a short video recorded on the owner's phone at the
 * business). Phoenix sets up everything on the website side; the
 * verification step is the client's, and until it is done the site
 * works fully with only its Google reviews section waiting.
 */

const GBP_GUIDE_TEXT = [
  'YOUR GOOGLE BUSINESS PROFILE: ONE SHORT STEP ONLY YOU CAN DO',
  'Your website shows your Google reviews, pulled straight from your Google Business Profile. A Google Business Profile is the free Google listing that puts your business on Google Search and Google Maps, with your hours, your contact details, and reviews from your real customers. That profile is how visitors to your site see those reviews, and how new customers find you on Search and Maps.',
  '',
  'Before a profile goes public, Google requires the business owner to verify it. Google only allows the owner to complete that step, so Phoenix Websites AI cannot do it for you, and nobody else can either. We set up everything on the website side; this one step is yours. It usually takes a few minutes.',
  '',
  'How to verify your profile:',
  '1. Sign in with the Google account that owns your profile, then open your Business Profile (search your business name on Google while signed in, or open the Google Maps app and tap your business).',
  '2. Choose the option to get verified and follow the prompts. Google will offer the verification methods it allows for your business; for most businesses that is a short video recording.',
  '3. If Google asks for a video, record it on your phone at your business in one take. Show what Google asks for, such as your business name and location (signage or the street outside), your equipment, products, or work vehicle, and something that proves you run the business (for example, unlocking the door or opening the register).',
  '4. Submit it and wait for Google to review it. Approval is handled by Google and usually takes a few days, though it can take longer.',
  '',
  'While you wait, your website works fully. The only part that waits is the Google reviews section of your site, which shows an under construction note until your profile is verified. Once Google approves your profile, your reviews switch on by themselves, and new Google reviews show on your site automatically with nothing more for you to do.',
  '',
  'Your profile belongs to you and your business, and you stay in charge of it. You can update your hours, photos, and details at any time from the same Google account. If you get stuck, reply to this email (keep ORDER in the subject line) and we will walk you through it.'
].join('\n');

function gbpGuideHtml(style) {
  const s = style || 'font-size: 13px; color: #475569; background: #f0f9ff; border: 1px solid #bae6fd; border-radius: 8px; padding: 14px 16px; line-height: 1.6; margin-bottom: 20px;';
  return `
      <div style="${s}">
        <strong style="display: block; margin-bottom: 6px; font-size: 14px;">Your Google Business Profile: one short step only you can do</strong>
        <p style="margin: 0 0 8px 0;">Your website shows your Google reviews, pulled straight from your Google Business Profile. A Google Business Profile is the free Google listing that puts your business on Google Search and Google Maps, with your hours, your contact details, and reviews from your real customers. That profile is how visitors to your site see those reviews, and how new customers find you on Search and Maps.</p>
        <p style="margin: 0 0 8px 0;">Before a profile goes public, Google requires the business owner to verify it. Google only allows the owner to complete that step, so Phoenix Websites AI cannot do it for you, and nobody else can either. We set up everything on the website side; this one step is yours. It usually takes a few minutes.</p>
        <p style="margin: 0 0 4px 0;"><strong>How to verify your profile:</strong></p>
        <ol style="margin: 0 0 8px 0; padding-left: 20px;">
          <li>Sign in with the Google account that owns your profile, then open your Business Profile (search your business name on Google while signed in, or open the Google Maps app and tap your business).</li>
          <li>Choose the option to get verified and follow the prompts. Google will offer the verification methods it allows for your business; for most businesses that is a short video recording.</li>
          <li>If Google asks for a video, record it on your phone at your business in one take. Show what Google asks for, such as your business name and location (signage or the street outside), your equipment, products, or work vehicle, and something that proves you run the business (for example, unlocking the door or opening the register).</li>
          <li>Submit it and wait for Google to review it. Approval is handled by Google and usually takes a few days, though it can take longer.</li>
        </ol>
        <p style="margin: 0 0 8px 0;">While you wait, your website works fully. The only part that waits is the Google reviews section of your site, which shows an under construction note until your profile is verified. Once Google approves your profile, your reviews switch on by themselves, and new Google reviews show on your site automatically with nothing more for you to do.</p>
        <p style="margin: 0;">Your profile belongs to you and your business, and you stay in charge of it. You can update your hours, photos, and details at any time from the same Google account. If you get stuck, reply to this email (keep ORDER in the subject line) and we will walk you through it.</p>
      </div>`;
}

module.exports = {
  GBP_GUIDE_TEXT,
  gbpGuideHtml
};
