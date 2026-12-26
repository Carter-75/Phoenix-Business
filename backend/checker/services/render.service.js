// Rendered-page fetching for sites that build their visible content
// with code after load (app shells). The raw source of such a page
// proves almost nothing about what visitors see, so the checker opens
// the page in a real headless browser, lets the code run, and analyzes
// the page visitors actually get. Every check then runs on every site.
//
// Production runs on Vercel, so the browser is the serverless Chromium
// build (@sparticuz/chromium) driven through puppeteer-core. Locally,
// CHROME_PATH can point at any installed Chromium instead.
const { assertPublicHost } = require('./ssrf.service');

let browserPromise = null;

async function launchBrowser() {
  // puppeteer-core ships as an ES module only, so it (and the
  // Chromium pack) load through dynamic import, not require.
  const puppeteer = (await import('puppeteer-core')).default;
  const localPath = process.env.CHROME_PATH || null;
  if (localPath) {
    return puppeteer.launch({
      executablePath: localPath,
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']
    });
  }
  const chromium = (await import('@sparticuz/chromium')).default;
  chromium.setGraphicsMode = false;
  return puppeteer.launch({
    executablePath: await chromium.executablePath(),
    headless: chromium.headless,
    args: chromium.args,
    defaultViewport: { width: 390, height: 844 }
  });
}

function withTimeout(promise, ms, label) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error(label + ' timed out')), ms))
  ]);
}

function getBrowser() {
  if (!browserPromise) {
    browserPromise = withTimeout(launchBrowser(), 25000, 'Browser launch').catch(err => {
      browserPromise = null;
      throw err;
    });
  }
  return browserPromise;
}

// Open the URL, wait for the app to build the page, and return the
// rendered HTML plus the final URL. The start URL and the URL the
// browser lands on are both validated against the SSRF guard. Any
// failure throws, and the caller falls back to the raw-source analysis.
async function renderPage(startUrl) {
  await assertPublicHost(startUrl);
  const browser = await getBrowser();
  const page = await browser.newPage();
  try {
    await page.setViewport({ width: 390, height: 844 });
    await page.setUserAgent('Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36 PhoenixWebsiteChecker/1.0');
    await page.goto(startUrl.toString(), { waitUntil: 'load', timeout: 30000 });
    // Wait until the app has actually built visible content (or the
    // cap passes), instead of waiting on network quiet that chatty
    // pages never give. Then a short settle for late rendering.
    await page.waitForFunction(
      () => document.body && document.body.innerText && document.body.innerText.trim().length > 200,
      { timeout: 9000 }
    ).catch(() => {});
    await new Promise(r => setTimeout(r, 800));
    const finalUrl = new URL(page.url());
    if (finalUrl.protocol !== 'http:' && finalUrl.protocol !== 'https:') {
      throw new Error('Rendered page landed somewhere that cannot be checked.');
    }
    await assertPublicHost(finalUrl);
    const html = await page.content();
    return { finalUrl, html };
  } finally {
    await page.close().catch(() => {});
  }
}

module.exports = { renderPage };
