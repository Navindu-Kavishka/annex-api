const { body } = require('express-validator');
const Settlement = require('../models/Settlement');
const crudRouter = require('../lib/crudRouter');

// allowed settlement fields
const FIELDS = ['fromUserId', 'toUserId', 'amountCents', 'date', 'note'];

// settlement validation rules
const rules = [
  body('fromUserId').isString().notEmpty().withMessage('fromUserId is required'),
  body('toUserId').isString().notEmpty().withMessage('toUserId is required'),
  body('amountCents').isInt({ min: 1 }).withMessage('amountCents must be a positive whole number'),
  body('date').isISO8601().withMessage('date must be an ISO date'),
  body('note').optional().isString(),
];

// Paying yourself would cancel out; it is a typo, not a payment.
function checkBody(body) {
  if (body.fromUserId && body.fromUserId === body.toUserId) {
    return { toUserId: 'Pick a different person to pay' };
  }
  return null;
}

// settlement crud router
module.exports = crudRouter({
  model: Settlement,
  fields: FIELDS,
  createdField: 'createdBy',
  rules,
  checkBody,
});