// Dedicated Mongoose connection for the Website Checker data.
//
// The checker moved into this project from its own app (Dec 26, 2026),
// and its data (check history, checker leads, the marketing list) stays
// in the checker's own database, named website-checker, so nothing is
// migrated or lost. MONGO_URI points at that database, exactly as it
// did in the checker project; the main Phoenix database keeps its own
// connection (MONGODB_URI) and its own Lead model, which is why the
// checker models live on this separate connection instead of the
// default one.
const mongoose = require('mongoose');

const connection = mongoose.createConnection();
let connectPromise = null;

function getConnection() {
  return connection;
}

function ensureCheckerDb() {
  if (!process.env.MONGO_URI) {
    return Promise.reject(new Error('MONGO_URI is not configured.'));
  }
  if (connection.readyState === 1) return Promise.resolve(connection);
  if (!connectPromise) {
    connectPromise = connection.openUri(process.env.MONGO_URI, { dbName: 'website-checker' })
      .then(() => connection)
      .catch(err => { connectPromise = null; throw err; });
  }
  return connectPromise;
}

module.exports = { getConnection, ensureCheckerDb };
