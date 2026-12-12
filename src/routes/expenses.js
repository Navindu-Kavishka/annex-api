const { body } = require('express-validator');
const Expense = require('../models/Expense');
const crudRouter = require('../lib/crudRouter');
const { escapeRegex } = require('../lib/fields');

// allowed expense fields
const FIELDS = [
  'title',
  'category',
  'amountCents',
  'paidBy',
  'date',
  'splitType',
  'shares',
  'note',
];

// validation rules
const rules = [
  body('title').trim().isLength({ min: 1, max: 80 }).withMessage('Title is 1 to 80 characters'),
  body('category')
    .optional()
    .isIn(['rent', 'electricity', 'water', 'internet', 'gas', 'groceries', 'other'])
    .withMessage('Pick a category from the list'),
  // amount and payer checks
  body('amountCents').isInt({ min: 1 }).withMessage('amountCents must be a positive whole number'),
  body('paidBy').isString().notEmpty().withMessage('paidBy is required'),
  body('date').isISO8601().withMessage('date must be an ISO date'),
  body('splitType').optional().isIn(['equal', 'custom']).withMessage('splitType is equal or custom'),
  // shares list checks
  body('shares').isArray({ min: 1 }).withMessage('shares must list who pays what'),
  body('shares.*.userId').isString().notEmpty().withMessage('Every share needs a userId'),
  body('shares.*.amountCents').isInt({ min: 0 }).withMessage('Every share needs whole cents'),
  body('note').optional().isString(),
];

// The one rule that protects the balance maths: shares must add up to the bill.
function checkBody(requestBody) {
  const shares = Array.isArray(requestBody.shares) ? requestBody.shares : [];
  const sum = shares.reduce((total, share) => total + Number(share.amountCents || 0), 0);

  // shares must match total
  if (sum !== Number(requestBody.amountCents)) {
    return { shares: 'The shares must add up to the total amount' };
  }
  return null;
}

// "?month=2026-12" as a date range, because dates are stored as ISO strings.
function monthRange(month) {
  const [year, monthNumber] = month.split('-').map(Number);
  const nextMonth = new Date(Date.UTC(year, monthNumber, 1));
  return { start: `${month}-01`, end: nextMonth.toISOString().slice(0, 10) };
}

// list filters
function filter(req, query) {
  if (req.query.category) query.category = req.query.category;

  // filter by month
  if (req.query.month && /^\d{4}-\d{2}$/.test(req.query.month)) {
    const { start, end } = monthRange(req.query.month);
    query.date = { $gte: start, $lt: end };
  }

  // search by title
  if (req.query.q) {
    query.title = { $regex: escapeRegex(req.query.q), $options: 'i' };
  }
}

// expense crud routes
module.exports = crudRouter({
  model: Expense,
  fields: FIELDS,
  createdField: 'createdBy',
  rules,
  checkBody,
  filter,
});