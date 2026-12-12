const express = require('express');
const { body } = require('express-validator');
const House = require('../models/House');
const Member = require('../models/Member');
const User = require('../models/User');
const requireAuth = require('../middleware/auth');
const checkValidation = require('../middleware/validate');
const { requireMember, requireAdmin } = require('../middleware/membership');
const { pickFields } = require('../lib/fields');

const router = express.Router();

router.use(requireAuth);

const HOUSE_FIELDS = ['name', 'address', 'landlordName', 'landlordPhone'];

// No 0/O or 1/I: people read this code aloud or copy it from a screenshot.
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function makeInviteCode() {
  const letters = Array.from(
    { length: 6 },
    () => CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)],
  );
  return letters.join('');
}

async function unusedInviteCode() {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const code = makeInviteCode();
    if (!(await House.exists({ inviteCode: code }))) return code;
  }
  throw new Error('Could not create a unique invite code');
}

const houseRules = [
  body('name').trim().isLength({ min: 1, max: 80 }).withMessage('House name is required (max 80 characters)'),
  body('address').optional().isLength({ max: 200 }).withMessage('Address is too long'),
  body('landlordName').optional().isLength({ max: 60 }).withMessage('Landlord name is too long'),
  body('landlordPhone').optional().isLength({ max: 20 }).withMessage('Landlord phone is too long'),
];

// POST /houses -> the creator becomes the first admin member.
router.post('/', houseRules, checkValidation, async (req, res) => {
  const house = await House.create({
    ...pickFields(req.body, HOUSE_FIELDS),
    inviteCode: await unusedInviteCode(),
    createdBy: req.userId,
  });

  const user = await User.findById(req.userId);
  await Member.create({
    houseId: house._id,
    userId: req.userId,
    displayName: user.name,
    role: 'admin',
    joinedAt: new Date(),
  });

  return res.status(201).json(house);
});

// invite code validation rules
const joinRules = [
  body('inviteCode')
    .trim()
    .isLength({ min: 6, max: 6 })
    .withMessage('The invite code is 6 characters'),
];

// POST /houses/join { inviteCode } -> 200 even if you are already inside.
router.post('/join', joinRules, checkValidation, async (req, res) => {
  // find house by invite code
  const inviteCode = req.body.inviteCode.toUpperCase();
  const house = await House.findOne({ inviteCode, deleted: false });

  // no house found
  if (!house) {
    return res.status(404).json({
      error: 'not_found',
      message: 'No house uses that invite code',
    });
  }

  // look for existing membership
  const existing = await Member.findOne({ houseId: house._id, userId: req.userId });

  if (existing && existing.active && !existing.deleted) {
    return res.json(house); // already a member: joining twice changes nothing
  }

  // rejoin old membership
  if (existing) {
    // Left earlier: switch the old row back on instead of making a second one.
    existing.active = true;
    existing.deleted = false;
    existing.role = 'member';
    existing.version += 1;
    await existing.save();
  } else {
    const user = await User.findById(req.userId);
    await Member.create({
      houseId: house._id,
      userId: req.userId,
      displayName: user.name,
      role: 'member',
      joinedAt: new Date(),
    });
  }

  return res.json(house);
});

// GET /houses/mine -> every house where I am still an active member.
router.get('/mine', async (req, res) => {
  const memberships = await Member.find({ userId: req.userId, active: true, deleted: false });
  const houseIds = memberships.map((member) => member.houseId);
  const houses = await House.find({ _id: { $in: houseIds }, deleted: false }).sort({
    updatedAt: -1,
  });
  return res.json(houses);
});

// get one house
router.get('/:hid', requireMember, async (req, res) => {
  const house = await House.findOne({ _id: req.houseId, deleted: false });
  if (!house) {
    return res.status(404).json({ error: 'not_found', message: 'House not found' });
  }
  return res.json(house);
});

// house update validation rules
const houseUpdateRules = [
  ...houseRules,
  body('version').isInt({ min: 1 }).withMessage('version is required'),
];

// edit house details
router.put('/:hid', requireMember, requireAdmin, houseUpdateRules, checkValidation, async (req, res) => {
  const house = await House.findOneAndUpdate(
    { _id: req.houseId, version: req.body.version, deleted: false },
    { ...pickFields(req.body, HOUSE_FIELDS), $inc: { version: 1 } },
    { returnDocument: 'after' },
  );
  if (house) return res.json(house);

  // check why update failed
  const current = await House.findOne({ _id: req.houseId });
  if (!current) {
    return res.status(404).json({ error: 'not_found', message: 'House not found' });
  }
  // version conflict response
  return res.status(409).json({
    error: 'version_conflict',
    message: 'This house changed somewhere else. Reload and try again.',
    server: current,
  });
});

// soft delete house
router.delete('/:hid', requireMember, requireAdmin, async (req, res) => {
  await House.updateOne({ _id: req.houseId }, { deleted: true, $inc: { version: 1 } });
  return res.status(204).end();
});

module.exports = router;