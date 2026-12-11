const { Schema, model } = require('mongoose');
const { applySyncFields } = require('../lib/syncFields');

const houseSchema = new Schema({
  name: { type: String, required: true, trim: true },
  address: { type: String, default: '', trim: true },
  inviteCode: { type: String, required: true, unique: true, uppercase: true, trim: true },
  landlordName: { type: String, default: '', trim: true },
  landlordPhone: { type: String, default: '', trim: true },
  createdBy: { type: String, required: true },
});

applySyncFields(houseSchema);

module.exports = model('House', houseSchema);