// DB gate for the Dream Chat routes. The Dream Chat routers are
// mounted ahead of the main site's own /api routes, so this gate only
// holds a request when the path actually belongs to Dream Chat's
// account features (auth, conversations). Chat and status pass
// straight through: in the standalone app they always worked with no
// database at all, so guests can chat even if the Dream Chat database
// is unreachable. Account routes that reach the handlers without a
// connection get the friendly "accounts are not switched on" reply
// from requireDb, exactly as the standalone app behaved.
const { ensureDreamsDb } = require('./db');

function isDreamsAccountPath(req) {
  const p = req.path || '/';
  return p === '/auth' || p.startsWith('/auth/')
    || p === '/conversations' || p.startsWith('/conversations/');
}

async function dreamsDbGate(req, res, next) {
  if (!isDreamsAccountPath(req)) return next();
  try {
    await ensureDreamsDb();
  } catch (err) {
    // Not fatal here: requireDb in the route answers with the plain
    // "accounts are not switched on yet" message, and the chat keeps
    // working for guests either way.
    console.error('[dreams-db] connection failed:', err.message);
  }
  return next();
}

module.exports = { dreamsDbGate };
