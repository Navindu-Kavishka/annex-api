const { Schema, model } = require('mongoose');
const { applySyncFields } = require('../lib/syncFields');

// Problems the tenants want the landlord to fix.
const issueSchema = new Schema({
  // house link
  houseId: { type: String, required: true, index: true },
  title: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  // priority and status
  priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
  status: { type: String, enum: ['open', 'in_progress', 'fixed'], default: 'open' },
  reportedBy: { type: String, required: true },
});

// add sync fields
applySyncFields(issueSchema);

// export issue model
module.exports = model('Issue', issueSchema);