const { body } = require('express-validator');
const Issue = require('../models/Issue');
const crudRouter = require('../lib/crudRouter');

// editable issue fields
const FIELDS = ['title', 'description', 'priority', 'status'];

// issue validation rules
const rules = [
  body('title').trim().isLength({ min: 1, max: 80 }).withMessage('Title is 1 to 80 characters'),
  body('description').optional().isString(),
  body('priority').optional().isIn(['low', 'medium', 'high']).withMessage('Priority must be low, medium or high'),
  body('status').optional().isIn(['open', 'in_progress', 'fixed']).withMessage('Status must be open, in_progress or fixed'),
];

// The issues screen has filter chips: open, in progress, fixed.
function filter(req, query) {
  // filter by status
  if (req.query.status) query.status = req.query.status;
}

// crud router for issues
module.exports = crudRouter({
  model: Issue,
  fields: FIELDS,
  createdField: 'reportedBy',
  rules,
  filter,
});