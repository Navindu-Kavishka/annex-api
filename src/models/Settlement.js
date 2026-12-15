const { Schema, model } = require('mongoose');
const { applySyncFields } = require('../lib/syncFields');

// settlement payment record
const settlementSchema = new Schema({
  // settlement fields
  houseId: { type: String, required: true, index: true },
  fromUserId: { type: String, required: true },
  toUserId: { type: String, required: true },
  amountCents: { type: Number, required: true, min: 1 },
  date: { type: String, required: true },
  note: { type: String, default: '' },
  createdBy: { type: String, required: true },
});

// add sync fields
applySyncFields(settlementSchema);

// export settlement model
module.exports = model('Settlement', settlementSchema);