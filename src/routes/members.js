const express = require('express');
const { body } = require('express-validator');
const Member = require('../models/Member');
const checkValidation = require('../middleware/validate');
const { requireMember, requireAdmin } = require('../middleware/membership');

// mergeParams keeps :hid from the parent route (/houses/:hid/members).
const router = express.Router({ mergeParams: true });

// only house members allowed
router.use(requireMember);

// list members of the house
router.get('/', async (req, res) => {
  const members = await Member.find({ houseId: req.houseId, deleted: false }).sort({
    joinedAt: 1,
  });
  return res.json(members);
});

// role change rules
const roleRules = [
  body('role').isIn(['admin', 'member']).withMessage('Role must be admin or member'),
  body('version').isInt({ min: 1 }).withMessage('version is required'),
];

// change member role
router.put('/:id', requireAdmin, roleRules, checkValidation, async (req, res) => {
  const member = await Member.findOneAndUpdate(
    { _id: req.params.id, houseId: req.houseId, version: req.body.version, deleted: false },
    { role: req.body.role, $inc: { version: 1 } },
    { returnDocument: 'after' },
  );
  if (member) return res.json(member);

  // missing or version conflict
  const current = await Member.findOne({ _id: req.params.id, houseId: req.houseId });
  if (!current) {
    return res.status(404).json({ error: 'not_found', message: 'Member not found' });
  }
  return res.status(409).json({
    error: 'version_conflict',
    message: 'This member changed somewhere else. Reload and try again.',
    server: current,
  });
});

// An admin can remove anybody; everybody can remove (leave) themselves.
router.delete('/:id', async (req, res) => {
  const member = await Member.findOne({ _id: req.params.id, houseId: req.houseId });
  if (!member) {
    return res.status(404).json({ error: 'not_found', message: 'Member not found' });
  }

  // check admin or self
  const isMe = member.userId === req.userId;
  if (req.member.role !== 'admin' && !isMe) {
    return res.status(403).json({
      error: 'forbidden',
      message: 'Only an admin can remove someone else',
    });
  }

  // already removed
  if (member.deleted) return res.status(204).end();

  // soft delete member
  member.deleted = true;
  member.active = false;
  member.version += 1;
  await member.save();
  return res.status(204).end();
});

// export router
module.exports = router;