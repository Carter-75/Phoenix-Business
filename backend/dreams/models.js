// Dream Chat models, bound to the dedicated Dream Chat connection
// (see db.js). Schemas are Dream Chat's own, unchanged from its
// standalone app, so the moved code reads and writes the existing
// collections (users, conversations in the dream-chat database)
// exactly as before.
const mongoose = require('mongoose');
const { getConnection } = require('./db');

const conn = getConnection();

// A Dream Chat account is just an email, per Carter's spec: no username,
// no profile fields. Password hash exists only for email sign ups;
// Google accounts have no password.
const UserSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  passwordHash: { type: String, default: null },
  googleSub: { type: String, default: null, index: true },
  provider: { type: String, enum: ['local', 'google'], required: true },
  createdAt: { type: Date, default: Date.now }
});

const MessageSchema = new mongoose.Schema({
  role: { type: String, enum: ['user', 'assistant'], required: true },
  content: { type: String, required: true, maxlength: 10000 }
}, { _id: false });

// One saved chat thread belonging to one account.
const ConversationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, default: 'New conversation', maxlength: 120 },
  archived: { type: Boolean, default: false },
  messages: { type: [MessageSchema], default: [] },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

ConversationSchema.index({ userId: 1, updatedAt: -1 });

module.exports = {
  User: conn.models.User || conn.model('User', UserSchema),
  Conversation: conn.models.Conversation || conn.model('Conversation', ConversationSchema)
};
