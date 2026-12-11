const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body } = require('express-validator');
const User = require('../models/User');
const requireAuth = require('../middleware/auth');
const checkValidation = require('../middleware/validate');
const { pickFields } = require('../lib/fields');

const router = express.Router();

// The token carries only the user id (as "sub"). Everything else is loaded
// from the database, so a renamed user never has a stale token.
function signToken(userId) {
  return jwt.sign({ sub: userId }, process.env.JWT_SECRET, { expiresIn: '30d' });
}

const registerRules = [
  body('name').trim().isLength({ min: 1, max: 60 }).withMessage('Name is required (max 60 characters)'),
  body('email').isEmail().withMessage('Enter a valid email').normalizeEmail(),
  body('phone').optional({ values: 'falsy' }).isLength({ max: 20 }).withMessage('Phone is too long'),
  body('password').isLength({ min: 6 }).withMessage('Password needs at least 6 characters'),
];

router.post('/register', registerRules, checkValidation, async (req, res) => {
  const email = req.body.email;

  if (await User.exists({ email })) {
    return res.status(409).json({
      error: 'email_taken',
      message: 'That email is already registered',
    });
  }

  const passwordHash = await bcrypt.hash(req.body.password, 10);
  const user = await User.create({
    name: req.body.name,
    email,
    phone: req.body.phone || '',
    passwordHash,
  });

  return res.status(201).json({ token: signToken(user._id), user });
});

const loginRules = [
  body('email').isEmail().withMessage('Enter a valid email').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required'),
];

router.post('/login', loginRules, checkValidation, async (req, res) => {
  const user = await User.findOne({ email: req.body.email });
  const passwordMatches = user && (await bcrypt.compare(req.body.password, user.passwordHash));

  if (!passwordMatches) {
    // Same answer for "no such email" and "wrong password": do not tell
    // strangers which emails are registered.
    return res.status(401).json({
      error: 'unauthorized',
      message: 'Email or password is wrong',
    });
  }

  return res.json({ token: signToken(user._id), user });
});

router.get('/me', requireAuth, async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) {
    return res.status(401).json({ error: 'unauthorized', message: 'Account no longer exists' });
  }
  return res.json(user);
});

const profileRules = [
  body('name').optional().trim().isLength({ min: 1, max: 60 }).withMessage('Name is required (max 60 characters)'),
  body('phone').optional({ values: 'falsy' }).isLength({ max: 20 }).withMessage('Phone is too long'),
];

router.put('/me', requireAuth, profileRules, checkValidation, async (req, res) => {
  const user = await User.findByIdAndUpdate(req.userId, pickFields(req.body, ['name', 'phone']), {
    returnDocument: 'after',
  });
  return res.json(user);
});

module.exports = router;