// Dedicated Mongoose connection for the Dream Chat data.
//
// Dream Chat moved into this project from its own app (Dec 26, 2026),
// and its data (accounts and saved conversations) stays in its own
// database, named dream-chat, on the same Atlas cluster as the other
// Phoenix databases, so nothing is migrated or lost. DREAMS_MONGO_URI
// points at that database; the main Phoenix database keeps its own
// connection (MONGODB_URI) and the checker keeps its own (MONGO_URI),
// which is why the Dream Chat models live on this separate connection
// instead of the default one.
const mongoose = require('mongoose');

const connection = mongoose.createConnection();
let connectPromise = null;

function getConnection() {
  return connection;
}

function ensureDreamsDb() {
  if (!process.env.DREAMS_MONGO_URI) {
    return Promise.reject(new Error('DREAMS_MONGO_URI is not configured.'));
  }
  if (connection.readyState === 1) return Promise.resolve(connection);
  if (!connectPromise) {
    connectPromise = connection.openUri(process.env.DREAMS_MONGO_URI, {
      dbName: 'dream-chat',
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 10000
    })
      .then(() => connection)
      .catch(err => { connectPromise = null; throw err; });
  }
  return connectPromise;
}

module.exports = { getConnection, ensureDreamsDb };
