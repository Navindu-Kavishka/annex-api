const { Schema, model } = require('mongoose');
const { applySyncFields } = require('../lib/syncFields');

// shopping item schema
const shoppingItemSchema = new Schema({
  houseId: { type: String, required: true, index: true },
  name: { type: String, required: true, trim: true },
  quantity: { type: String, default: '' },
  note: { type: String, default: '' },
  addedBy: { type: String, required: true },
  // bought status fields
  bought: { type: Boolean, default: false },
  boughtBy: { type: String, default: null },
});

// add sync fields
applySyncFields(shoppingItemSchema);

// export shopping item model
module.exports = model('ShoppingItem', shoppingItemSchema);