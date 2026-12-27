// PageSpeed Insights (mobile). Works without an API key at low quota;
// set PAGESPEED_API_KEY for production volume. Returns null on any
// failure so the check can continue with the fetched page alone, and
// the report simply leaves the speed data out rather than guessing.
const PSI_ENDPOINT = 'https://www.googleapis.com/pagespeedonline/v5/runPagespeed';

async function fetchPageSpeed(targetUrl) {
  const params = new URLSearchParams();
  params.set('url', targetUrl);
  params.set('strategy', 'mobile');
  for (const c of ['performance', 'accessibility', 'best-practices', 'seo']) params.append('category', c);
  if (process.env.PAGESPEED_API_KEY) params.set('key', process.env.PAGESPEED_API_KEY);

  let res = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 50000);
    try {
      res = await fetch(`${PSI_ENDPOINT}?${params.toString()}`, { signal: controller.signal });
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
    if (res.ok) break;
    // One retry on quota or server errors; anything else is final.
    if (attempt === 0 && (res.status === 429 || res.status >= 500)) {
      await new Promise(r => setTimeout(r, 3000));
      res = null;
      continue;
    }
    return null;
  }
  if (!res || !res.ok) return null;
  let data;
  try {
    data = await res.json();
  } catch {
    return null;
  }
  const lh = data.lighthouseResult;
  if (!lh) return null;
  const cats = lh.categories || {};
  const audits = lh.audits || {};
  const score = id => (cats[id] && typeof cats[id].score === 'number') ? Math.round(cats[id].score * 100) : null;
  const audit = id => audits[id] || null;
  const lcp = audit('largest-contentful-paint');
  const fcp = audit('first-contentful-paint');
  const cls = audit('cumulative-layout-shift');
  const inp = audit('interaction-to-next-paint');
  const tbt = audit('total-blocking-time');
  const shot = audit('final-screenshot');
  const tapTargets = audit('tap-targets');
  return {
    performance: score('performance'),
    accessibility: score('accessibility'),
    bestPractices: score('best-practices'),
    seo: score('seo'),
    lcpSeconds: lcp && typeof lcp.numericValue === 'number' ? lcp.numericValue / 1000 : null,
    fcpSeconds: fcp && typeof fcp.numericValue === 'number' ? fcp.numericValue / 1000 : null,
    cls: cls && typeof cls.numericValue === 'number' ? cls.numericValue : null,
    inpMs: inp && typeof inp.numericValue === 'number' ? inp.numericValue : null,
    tbtMs: tbt && typeof tbt.numericValue === 'number' ? tbt.numericValue : null,
    tapTargetsScore: tapTargets && typeof tapTargets.score === 'number' ? Math.round(tapTargets.score * 100) : null,
    screenshot: shot && shot.details && typeof shot.details.data === 'string' ? shot.details.data : null
  };
}

module.exports = { fetchPageSpeed };
