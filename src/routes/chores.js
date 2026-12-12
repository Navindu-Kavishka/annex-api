const express = require('express');
const { body } = require('express-validator');
const Chore = require('../models/Chore');
const ChoreLog = require('../models/ChoreLog');
const crudRouter = require('../lib/crudRouter');
const checkValidation = require('../middleware/validate');
const { requireMember } = require('../middleware/membership');

// editable chore fields
const FIELDS = [
  'title',
  'frequency',
  'rotation',
  'currentIndex',
  'lastDoneBy',
  'lastDoneAt',
];

// chore validation rules
const rules = [
  body('title').trim().isLength({ min: 1, max: 80 }).withMessage('Title is 1 to 80 characters'),
  body('frequency').optional().isIn(['daily', 'weekly']).withMessage('Frequency is daily or weekly'),
  body('rotation').isArray({ min: 1 }).withMessage('rotation needs at least one member'),
  body('rotation.*').isString().notEmpty().withMessage('rotation holds user ids'),
  body('currentIndex').optional().isInt({ min: 0 }).withMessage('currentIndex must be zero or more'),
  body('lastDoneBy').optional({ values: 'null' }).isString(),
  body('lastDoneAt').optional({ values: 'null' }).isString(),
];

// currentIndex is an array position, so it must point at somebody.
function checkBody(requestBody) {
  if (
    Array.isArray(requestBody.rotation) &&
    Number(requestBody.currentIndex) >= requestBody.rotation.length
  ) {
    return { currentIndex: 'currentIndex must point at somebody in the rotation' };
  }
  return null;
}

// chores router
const router = express.Router({ mergeParams: true });

// house members only
router.use(requireMember);

// POST /houses/:hid/chores/:id/done { version }
// Doing a chore is not a normal update: the turn moves on and we log it.
router.post(
  '/:id/done',
  [body('version').isInt({ min: 1 }).withMessage('version is required').toInt()],
  checkValidation,
  async (req, res) => {
    // find the chore
    const chore = await Chore.findOne({
      _id: req.params.id,
      houseId: req.houseId,
      deleted: false,
    });
    if (!chore) {
      return res.status(404).json({ error: 'not_found', message: 'Chore not found' });
    }
    // version conflict check
    if (chore.version !== req.body.version) {
      return res.status(409).json({
        error: 'version_conflict',
        message: 'This chore changed somewhere else. Reload and try again.',
        server: chore,
      });
    }

    // move turn to next member
    const doneAt = new Date().toISOString();
    chore.lastDoneBy = req.userId;
    chore.lastDoneAt = doneAt;
    chore.currentIndex = (chore.currentIndex + 1) % chore.rotation.length;
    chore.version += 1;
    await chore.save();

    // log who did it
    await ChoreLog.create({
      houseId: req.houseId,
      choreId: chore._id,
      doneBy: req.userId,
      doneAt,
    });

    // return updated chore
    return res.json(chore);
  },
);

// GET /houses/:hid/chores/:id/logs -> newest first.
router.get('/:id/logs', async (req, res) => {
  const logs = await ChoreLog.find({
    choreId: req.params.id,
    houseId: req.houseId,
  }).sort({ doneAt: -1 });
  return res.json(logs);
});

// standard crud routes
router.use(
  crudRouter({
    model: Chore,
    fields: FIELDS,
    createdField: 'createdBy',
    rules,
    checkBody,
  }),
);

// export router
module.exports = router;