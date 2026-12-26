// One fetch of the homepage, following redirects manually so every hop
// is re-validated against the SSRF guard before it is requested.
const cheerio = require('cheerio');
const { assertPublicHost } = require('./ssrf.service');

const USER_AGENT = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const MAX_BYTES = 2 * 1024 * 1024;
const ACTION_WORDS = ['call', 'book', 'schedule', 'appointment', 'order', 'buy', 'quote', 'contact', 'get started', 'start', 'free', 'reserve', 'shop', 'menu', 'add to cart', 'add to bag', 'buy it now', 'buy now', 'checkout', 'check out'];
const BOOKING_HINTS = ['calendly', 'booksy', 'square.site/book', 'opentable', 'resy', 'acuityscheduling', '/book', '/booking', '/reserve', '/appointment', '/schedule'];

async function fetchOnce(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    return await fetch(url.toString(), {
      redirect: 'manual',
      signal: controller.signal,
      headers: { 'User-Agent': USER_AGENT, 'Accept': 'text/html,application/xhtml+xml' }
    });
  } finally {
    clearTimeout(timer);
  }
}

const MAX_ATTEMPTS = 3;
const RETRY_DELAYS_MS = [1500, 4000];

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

function describeError(err) {
  if (!err) return 'unknown error';
  const parts = [err.name, err.message].filter(Boolean).join(': ');
  if (!err.cause) return parts;
  const cause = err.cause;
  return parts + ' (cause: ' + (cause.code || cause.message || String(cause)) + ')';
}

// One hop of the redirect chain, with retries. Hosts intermittently
// stall or reset a single request from the checker's network and
// answer the next one right away (seen repeatedly with Vercel-hosted
// sites, where one stalled attempt used to fail the whole check even
// though the site was up). Every network-level failure is retried
// with a short backoff, and every failed attempt is logged with its
// cause so the production logs name the real failure. An HTTP
// response of any status is returned at once and judged by the
// caller, never retried.
async function fetchHop(url) {
  let lastErr = null;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      return await fetchOnce(url);
    } catch (err) {
      lastErr = err;
      console.error('[pagefetch] attempt', attempt, 'of', MAX_ATTEMPTS, 'failed for', url.toString(), describeError(err));
      if (attempt < MAX_ATTEMPTS) await sleep(RETRY_DELAYS_MS[attempt - 1]);
    }
  }
  console.error('[pagefetch] all', MAX_ATTEMPTS, 'attempts failed for', url.toString(), describeError(lastErr));
  throw new Error('That website could not be reached. Check the address and try again.');
}

async function fetchWithValidation(startUrl) {
  let current = startUrl;
  for (let hop = 0; hop <= 5; hop++) {
    await assertPublicHost(current);
    const res = await fetchHop(current);
    if ([301, 302, 303, 307, 308].includes(res.status)) {
      const loc = res.headers.get('location');
      if (!loc) throw new Error('That website could not be reached. Check the address and try again.');
      current = new URL(loc, current);
      if (current.protocol !== 'http:' && current.protocol !== 'https:') {
        throw new Error('That website sent us somewhere that cannot be checked.');
      }
      continue;
    }
    const text = await res.text();
    return { finalUrl: current, status: res.status, html: text.slice(0, MAX_BYTES), contentType: res.headers.get('content-type') || '' };
  }
  throw new Error('That website redirected too many times to check.');
}

function digitsOnly(s) { return String(s || '').replace(/\D/g, ''); }

function analyzePage({ finalUrl, status, html }) {
  const $ = cheerio.load(html);
  const isHttps = finalUrl.protocol === 'https:';

  const title = ($('head > title').first().text() || '').trim();
  const metaDesc = ($('meta[name="description"]').attr('content') || '').trim();
  const viewport = $('meta[name="viewport"]').length > 0;

  const h1s = $('h1').map((_, el) => $(el).text().trim()).get().filter(Boolean);
  const headingLevels = $('h1, h2, h3, h4, h5, h6').map((_, el) => parseInt(el.tagName.slice(1), 10)).get();
  let headingSkips = 0;
  for (let i = 1; i < headingLevels.length; i++) {
    if (headingLevels[i] > headingLevels[i - 1] + 1) headingSkips++;
  }

  const telLinks = $('a[href^="tel:"]').length;
  const firstTel = telLinks ? ($('a[href^="tel:"]').first().attr('href') || '').replace(/^tel:/, '') : null;
  const mailtoLinks = $('a[href^="mailto:"]').length;
  const forms = $('form').length;

  const hrefs = $('a[href]').map((_, el) => ($(el).attr('href') || '').toLowerCase()).get();
  const bookingLink = hrefs.some(h => BOOKING_HINTS.some(hint => h.includes(hint)));

  // Call to action: an early link or button with action wording. "Early"
  // is approximated by document order (header, nav, or first sections),
  // which is where an above-the-fold CTA lives in the markup. The scan
  // covers form controls too (a store's Add to Cart is a submit button
  // inside the product form) and runs deep enough to get past a large
  // store header and nav before reaching the main content.
  let ctaText = null;
  const candidates = $('header a, header button, nav a, nav button, main a, main button, main input, section a, section button, section input, form a, form button, form input, body > a, body > button').slice(0, 250);
  candidates.each((_, el) => {
    if (ctaText) return;
    const text = (($(el).text() || $(el).attr('value') || '')).trim().toLowerCase();
    if (text && text.length <= 40 && ACTION_WORDS.some(w => text.includes(w))) {
      ctaText = ($(el).text() || $(el).attr('value') || '').trim();
    }
  });

  // Structured data.
  const types = new Set();
  let schemaPhone = null, schemaName = null, schemaCity = null;
  $('script[type="application/ld+json"]').each((_, el) => {
    let parsed;
    try { parsed = JSON.parse($(el).text()); } catch { return; }
    const nodes = Array.isArray(parsed) ? parsed : (parsed['@graph'] || [parsed]);
    for (const node of nodes) {
      if (!node || typeof node !== 'object') continue;
      const t = node['@type'];
      (Array.isArray(t) ? t : [t]).forEach(x => { if (x) types.add(String(x)); });
      if (!schemaPhone && node.telephone) schemaPhone = String(node.telephone);
      if (!schemaName && node.name) schemaName = String(node.name);
      const addr = node.address;
      if (addr && typeof addr === 'object' && !schemaCity && addr.addressLocality) schemaCity = String(addr.addressLocality);
    }
  });
  const BUSINESS_TYPES = ['LocalBusiness', 'Restaurant', 'Store', 'Dentist', 'Attorney', 'Plumber', 'Electrician', 'AutoRepair', 'BeautySalon', 'BarberShop', 'Bakery', 'CafeOrCoffeeShop', 'HealthAndBeautyBusiness', 'ProfessionalService', 'FoodEstablishment', 'HomeAndConstructionBusiness', 'MedicalBusiness', 'RealEstateAgent', 'Hotel', 'LodgingBusiness'];
  const hasBusinessSchema = [...types].some(t => BUSINESS_TYPES.some(bt => t.toLowerCase().includes(bt.toLowerCase())) || t === 'Organization');

  // Visible text: phones, trust signals, business name and city guesses.
  const bodyText = $('body').text().replace(/\s+/g, ' ').trim();
  const phoneMatch = bodyText.match(/(\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}/);
  const visiblePhone = schemaPhone || (phoneMatch ? phoneMatch[0] : null);
  const nameGuess = ($('meta[property="og:site_name"]').attr('content') || schemaName || (title ? title.split(/[|\-–·:]/)[0].trim() : '') || '').trim();
  let cityGuess = schemaCity;
  if (!cityGuess) {
    const m = bodyText.match(/\b([A-Z][a-z]+(?: [A-Z][a-z]+){0,2}),\s*([A-Z]{2})\s+\d{5}\b/);
    if (m) cityGuess = m[1];
  }

  const trustFound = [];
  const lower = bodyText.toLowerCase();
  if (/(testimonial|reviews? (from|by)|what (our )?(customers|clients) say|★|stars)/.test(lower)) trustFound.push('customer reviews or testimonials on the page');
  if (/licensed/.test(lower)) trustFound.push('licensed');
  if (/insured|bonded/.test(lower)) trustFound.push('insured');
  if (/guarantee|warranty/.test(lower)) trustFound.push('a guarantee');
  if (/(since|est\.?|founded)\s+(in\s+)?(19|20)\d{2}/.test(lower)) trustFound.push('years in business');
  if (/family[\s-]owned|locally owned/.test(lower)) trustFound.push('locally owned');

  const imgs = $('img').slice(0, 50);
  let imgTotal = 0, imgMissingAlt = 0;
  imgs.each((_, el) => { imgTotal++; if ($(el).attr('alt') === undefined) imgMissingAlt++; });

  let mixedContentCount = 0;
  if (isHttps) {
    $('img[src^="http://"], script[src^="http://"], link[href^="http://"]').each(() => { mixedContentCount++; });
  }

  const faviconLink = $('link[rel~="icon"]').length > 0 || $('link[rel="apple-touch-icon"]').length > 0;

  // App-shell detection: some sites ship an almost empty page and build
  // the visible content with code after load. From the raw page source,
  // rendered-content checks (buttons, contact paths, trust signals) are
  // then unverifiable: absence in the source is not absence on the page.
  // The scorer uses this flag to leave those checks out instead of
  // guessing, per the spec's verify-or-omit rule.
  const visibleTextLength = bodyText.length;
  const frameworkMarker =
    html.includes('<app-root') || html.includes('ng-version') ||
    html.includes('id="root"') || html.includes('id="app"') ||
    html.includes('id="__next"') || html.includes('data-reactroot');
  const bundleScripts = (html.match(/<script[^>]+src="[^"]+\.js"/g) || []).length;
  // A shell can still ship a few hundred characters of static text
  // (loading notes, footer bits) around an empty app root, so a low
  // text count alone is not the test: framework marker plus bundle
  // scripts plus text well under what a real rendered homepage shows
  // is. Server-rendered pages carry thousands of characters of real
  // text and stay fully checkable.
  const spaShell = frameworkMarker && bundleScripts >= 1 &&
    (visibleTextLength < 250 || (visibleTextLength < 1500 && bundleScripts >= 2));

  return {
    finalUrl: finalUrl.toString(),
    status,
    reachable: status >= 200 && status < 400,
    isHttps,
    title, titleLength: title.length,
    metaDescription: metaDesc, metaDescriptionLength: metaDesc.length,
    viewport,
    h1Count: h1s.length, h1Text: h1s[0] || null, headingSkips,
    telLinks, firstTel, mailtoLinks, forms, bookingLink,
    hasContactPath: forms > 0 || mailtoLinks > 0 || bookingLink,
    ctaText,
    hasBusinessSchema,
    schemaTypes: [...types],
    visiblePhone, phoneDigits: digitsOnly(visiblePhone).slice(-10) || null,
    businessName: nameGuess || null,
    city: cityGuess || null,
    trustSignals: trustFound,
    imgTotal, imgMissingAlt,
    mixedContentCount,
    faviconLink,
    visibleTextLength,
    spaShell
  };
}

async function checkFavicon(finalUrl, hasLink) {
  if (hasLink) return true;
  // Tri-state: true only on a served icon, false only on a definitive
  // not-found, null when the probe could not settle it (a redirect we
  // did not follow before, a block, a stall). The scorer only reports
  // a missing icon on a verified false, never on an unknown.
  try {
    const favUrl = new URL('/favicon.ico', finalUrl);
    await assertPublicHost(favUrl);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch(favUrl.toString(), { redirect: 'follow', signal: controller.signal, headers: { 'User-Agent': USER_AGENT } });
      if (res.status === 200) return true;
      if (res.status === 404 || res.status === 410) return false;
      return null;
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return null;
  }
}

async function fetchAndAnalyze(startUrl) {
  const fetched = await fetchWithValidation(startUrl);
  if (!/text\/html|application\/xhtml/.test(fetched.contentType) && fetched.html && !fetched.html.includes('<')) {
    throw new Error('That address did not lead to a website page we can check.');
  }
  let page = analyzePage(fetched);
  // An error page is not the homepage. If the site answered with an
  // error status (a bot wall, a missing page, a rate limit), grading
  // that page would invent problems the real homepage may not have,
  // so the check fails honestly instead of reporting fake findings.
  if (!page.reachable) {
    throw new Error('That website would not show our checker its homepage (it answered with an error). It may be blocking automated visits, or that page may not exist.');
  }
  // App-shell pages build what visitors see with code after load, so
  // the raw source cannot settle the content checks. Render the page
  // in a real browser and analyze what visitors actually get, so
  // every check runs on every site. If rendering fails, the raw
  // analysis stands and the scorer leaves the unprovable checks out.
  if (page.spaShell) {
    try {
      const { renderPage } = require('./render.service');
      // Hard cap: a stuck browser must never stall a check. On any
      // failure or timeout the raw analysis stands.
      const rendered = await Promise.race([
        renderPage(fetched.finalUrl),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Render timed out')), 60000))
      ]);
      if (rendered && rendered.html) {
        const renderedPage = analyzePage({ finalUrl: rendered.finalUrl, status: fetched.status, html: rendered.html });
        // Facts already verified in the raw source (title, search
        // description, viewport, tab icon) must survive the render:
        // a render that captures an incomplete page can lose them,
        // and losing them would invent problems the site does not have.
        if (!renderedPage.title && page.title) { renderedPage.title = page.title; renderedPage.titleLength = page.titleLength; }
        if (!renderedPage.metaDescription && page.metaDescription) { renderedPage.metaDescription = page.metaDescription; renderedPage.metaDescriptionLength = page.metaDescriptionLength; }
        if (!renderedPage.viewport && page.viewport) renderedPage.viewport = true;
        if (!renderedPage.faviconLink && page.faviconLink) renderedPage.faviconLink = true;
        renderedPage.rendered = true;
        page = renderedPage;
      }
    } catch (err) {
      // Fall through with the raw-source analysis, keeping the reason
      // on the page so the report facts show why rendering was skipped.
      page.renderError = err && err.message ? err.message : 'render failed';
    }
  }
  page.hasFavicon = await checkFavicon(fetched.finalUrl, page.faviconLink);
  return page;
}

module.exports = { fetchAndAnalyze };
