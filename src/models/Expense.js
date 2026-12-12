const { Schema, model } = require('mongoose');
const { applySyncFields } = require('../lib/syncFields');

// One line of a bill: "Anupa owes 1000.00 of this 3000.00 bill".
// _id: false because a share is not a thing the app can address on its own.
const shareSchema = new Schema(
  {
    userId: { type: String, required: true },
    amountCents: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

// expense schema
const expenseSchema = new Schema({
  houseId: { type: String, required: true, index: true },
  title: { type: String, required: true, trim: true },
  // bill category
  category: {
    type: String,
    enum: ['rent', 'electricity', 'water', 'internet', 'gas', 'groceries', 'other'],
    default: 'other',
  },
  // amount and payer
  amountCents: { type: Number, required: true, min: 1 },
  paidBy: { type: String, required: true },
  date: { type: String, required: true },
  // how the bill is split
  splitType: { type: String, enum: ['equal', 'custom'], default: 'equal' },
  shares: { type: [shareSchema], default: [] },
  note: { type: String, default: '' },
  createdBy: { type: String, required: true },
});

// add sync fields
applySyncFields(expenseSchema);

// export expense model
module.exports = model('Expense', expenseSchema);