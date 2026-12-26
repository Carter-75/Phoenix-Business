// DB gate for the checker routes. The checker routers are mounted
// ahead of the main site's own /api routes, so this gate only holds a
// request when the path actually belongs to the checker (checks,
// unsubscribe, health, subscriber export). Every other path passes
// straight through without touching the checker database, so a checker
// database problem can never take the main site's API down with it.
const { ensureCheckerDb } = require('./db');

function isCheckerPath(req) {
  if ((req.baseUrl || '').endsWith('/checks')) return true;
  const p = (req.path || '/').replace(/^\/api(?=\/)/, '');
  return p === '/unsubscribe'
    || p === '/health'
    || p === '/subscribers/export'
    || p === '/checks'
    || p.startsWith('/checks/');
}

async function checkerDbGate(req, res, next) {
  if (!isCheckerPath(req)) return next();
  try {
    await ensureCheckerDb();
    return next();
  } catch (err) {
    console.error('[checker-db] connection failed:', err.message);
    return res.status(503).json({ error: 'The checker is having trouble right now. Try again in a few minutes.' });
  }
}

module.exports = { checkerDbGate };
