// Check orchestration. A check is created, run in process, and polled.
// If a poll arrives with no in-process job (a fresh serverless instance),
// the poll runs the check itself so the visitor still gets a result.
// Results for the same address are reused for 24 hours.
const { Check } = require('../models');
const { fetchAndAnalyze } = require('./pagefetch.service');
const { fetchPageSpeed } = require('./pagespeed.service');
const { matchPlace } = require('./places.service');
const { buildReport } = require('./scoring.service');

const jobs = new Map();
const DAY_MS = 24 * 60 * 60 * 1000;

function cacheKeyFor(parsed) {
  const host = parsed.hostname.toLowerCase();
  const path = parsed.pathname.replace(/\/+$/, '') || '/';
  return `${parsed.protocol}//${host}${path}`;
}

async function runCheck(check) {
  if (check.status === 'done' || check.status === 'failed') return check;
  check.status = 'running';
  check.startedAt = new Date();
  await check.save();
  try {
    const since = new Date(Date.now() - DAY_MS);
    const prior = await Check.findOne({
      _id: { $ne: check._id },
      normalizedUrl: check.normalizedUrl,
      status: 'done',
      completedAt: { $gte: since }
    }).sort({ completedAt: -1 });
    if (prior) {
      check.score = prior.score;
      check.categories = prior.categories;
      check.topLeaks = prior.topLeaks;
      check.screenshot = prior.screenshot;
      check.report = prior.report;
      check.cached = true;
      check.status = 'done';
      check.completedAt = new Date();
      await check.save();
      return check;
    }

    const parsed = new URL(check.url);
    const [page, psi] = await Promise.all([
      fetchAndAnalyze(parsed),
      fetchPageSpeed(check.url)
    ]);
    const place = await matchPlace(page);
    const report = buildReport({ url: check.url, page, psi, place });

    check.score = report.score;
    check.categories = report.categories;
    check.topLeaks = report.topLeaks;
    check.screenshot = psi ? psi.screenshot : null;
    check.report = report;
    check.status = 'done';
    check.completedAt = new Date();
    await check.save();
    return check;
  } catch (err) {
    check.status = 'failed';
    check.error = err && err.message ? err.message : 'The check could not be completed. Try again in a few minutes.';
    check.completedAt = new Date();
    await check.save();
    return check;
  }
}

async function startCheck(parsed, ip) {
  const check = await Check.create({
    url: parsed.toString(),
    normalizedUrl: cacheKeyFor(parsed),
    hostname: parsed.hostname.toLowerCase(),
    status: 'queued',
    requesterIp: ip || null
  });
  const job = runCheck(check).catch(() => {}).finally(() => jobs.delete(String(check._id)));
  jobs.set(String(check._id), job);
  return check;
}

async function getCheck(id) {
  const check = await Check.findById(id);
  if (!check) return null;
  if (check.status === 'done' || check.status === 'failed') return check;
  if (jobs.has(String(check._id))) return check;
  return runCheck(check);
}

module.exports = { startCheck, getCheck, cacheKeyFor };
