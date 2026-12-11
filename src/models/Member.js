const { Schema, model } = require('mongoose');
const { applySyncFields } = require('../lib/syncFields');

// The join between a user and a house. Keeping displayName here means an old
// house still shows who paid what after somebody renames their account.
const memberSchema = new Schema({
  houseId: { type: String, required: true, index: true },
  userId: { type: String, required: true, index: true },
  displayName: { type: String, required: true, trim: true },
  role: { type: String, enum: ['admin', 'member'], default: 'member' },
  active: { type: Boolean, default: true },
  joinedAt: { type: Date, default: Date.now },
});

memberSchema.index({ houseId: 1, userId: 1 }, { unique: true });

applySyncFields(memberSchema);

module.exports = model('Member', memberSchema);