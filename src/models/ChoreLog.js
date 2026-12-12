const { Schema, model } = require('mongoose');
const { applySyncFields } = require('../lib/syncFields');

// Append-only history: who cleaned what, and when. Used by the chore screen
// and by /changes, so old phones learn about chores done while they slept.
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