const { Schema, model } = require('mongoose');
const { applySyncFields } = require('../lib/syncFields');

// chore history log
const choreLogSchema = new Schema({
  // chore log fields
  houseId: { type: String, required: true, index: true },
  choreId: { type: String, required: true, index: true },
  doneBy: { type: String, required: true },
  doneAt: { type: String, required: true },
});

// add sync fields
applySyncFields(choreLogSchema);

// export chore log model
module.exports = model('ChoreLog', choreLogSchema);