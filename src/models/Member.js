const { Schema, model } = require('mongoose');
const { applySyncFields } = require('../lib/syncFields');

// house member record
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