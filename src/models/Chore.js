const { Schema, model } = require('mongoose');
const { applySyncFields } = require('../lib/syncFields');

// rotation holds the user ids in turn order; currentIndex is whose turn it is.
const choreSchema = new Schema({
  // house and chore details
  houseId: { type: String, required: true, index: true },
  title: { type: String, required: true, trim: true },
  frequency: { type: String, enum: ['daily', 'weekly'], default: 'weekly' },
  // turn order fields
  rotation: { type: [String], default: [] },
  currentIndex: { type: Number, default: 0 },
  // last completion info
  lastDoneBy: { type: String, default: null },
  lastDoneAt: { type: String, default: null },
  createdBy: { type: String, required: true },
});

// add sync fields
applySyncFields(choreSchema);

// export chore model
module.exports = model('Chore', choreSchema);