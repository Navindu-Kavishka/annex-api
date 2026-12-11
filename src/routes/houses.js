const express = require('express');
const { body } = require('express-validator');
const House = require('../models/House');
const Member = require('../models/Member');
const User = require('../models/User');
const requireAuth = require('../middleware/auth');
const checkValidation = require('../middleware/validate');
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

// GET /houses/mine -> every house where I am still an active member.
router.get('/mine', async (req, res) => {
  const memberships = await Member.find({ userId: req.userId, active: true, deleted: false });
  const houseIds = memberships.map((member) => member.houseId);
  const houses = await House.find({ _id: { $in: houseIds }, deleted: false }).sort({
    updatedAt: -1,
  });
  return res.json(houses);
});

module.exports = router;