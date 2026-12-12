const express = require('express');
const { body } = require('express-validator');
const ShoppingItem = require('../models/ShoppingItem');
const checkValidation = require('../middleware/validate');
const { requireMember } = require('../middleware/membership');
const { pickFields } = require('../lib/fields');

// router with house id
const router = express.Router({ mergeParams: true });

// members only
router.use(requireMember);

// allowed item fields
const FIELDS = ['name', 'quantity', 'note', 'bought', 'boughtBy'];

// shopping item validation rules
const itemRules = [
  body('name').trim().isLength({ min: 1, max: 60 }).withMessage('Name is 1 to 60 characters'),
  body('quantity').optional().isLength({ max: 20 }).withMessage('Quantity is at most 20 characters'),
  body('note').optional().isString(),
  body('bought').optional().isBoolean().withMessage('bought must be true or false'),
  body('boughtBy').optional({ values: 'null' }).isString(),
];

// GET /houses/:hid/shopping-items
router.get('/', async (req, res) => {
  // load house shopping items
  const items = await ShoppingItem.find({
    houseId: req.houseId,
    deleted: false,
  }).sort({ updatedAt: -1 });
  return res.json(items);
});

// POST /houses/:hid/shopping-items
router.post('/', itemRules, checkValidation, async (req, res) => {
  // retry with existing id
  if (req.body.id) {
    const existing = await ShoppingItem.findOne({ _id: req.body.id, houseId: req.houseId });
    if (existing) return res.status(200).json(existing);
    // id used by another house
    if (await ShoppingItem.exists({ _id: req.body.id })) {
      return res.status(404).json({
        error: 'not_found',
        message: 'That id belongs to another house',
      });
    }
  }

  // create new item
  const item = await ShoppingItem.create({
    ...pickFields(req.body, FIELDS),
    _id: req.body.id,
    houseId: req.houseId,
    addedBy: req.userId,
  });
  return res.status(201).json(item);
});

// PUT /houses/:hid/shopping-items/:id
const updateRules = [
  ...itemRules,
  body('version').isInt({ min: 1 }).withMessage('version is required'),
];

// update item with version check
router.put('/:id', updateRules, checkValidation, async (req, res) => {
  const item = await ShoppingItem.findOneAndUpdate(
    { _id: req.params.id, houseId: req.houseId, version: req.body.version, deleted: false },
    { ...pickFields(req.body, FIELDS), $inc: { version: 1 } },
    { returnDocument: 'after' },
  );
  // return updated item
  if (item) return res.json(item);

  // find item to tell missing from conflict
  const current = await ShoppingItem.findOne({ _id: req.params.id, houseId: req.houseId });
  if (!current) {
    return res.status(404).json({ error: 'not_found', message: 'No such item in this house' });
  }
  // send version conflict
  return res.status(409).json({
    error: 'version_conflict',
    message: 'This item changed somewhere else. Reload and try again.',
    server: current,
  });
});

// DELETE /houses/:hid/shopping-items/:id
router.delete('/:id', async (req, res) => {
  // find item in this house
  const item = await ShoppingItem.findOne({ _id: req.params.id, houseId: req.houseId });
  if (!item) {
    return res.status(404).json({ error: 'not_found', message: 'No such item in this house' });
  }
  // already deleted
  if (item.deleted) return res.status(204).end();

  // soft delete and bump version
  item.deleted = true;
  item.version += 1;
  await item.save();
  return res.status(204).end();
});

module.exports = router;