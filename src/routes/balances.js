const express = require('express');
const Member = require('../models/Member');
const Expense = require('../models/Expense');
const Settlement = require('../models/Settlement');
const { requireMember } = require('../middleware/membership');
const { calculateBalances } = require('../lib/balances');

// router for house balances
const router = express.Router({ mergeParams: true });

// only house members allowed
router.use(requireMember);

// GET /houses/:hid/balances -> net per member plus the shortest way to settle.
router.get('/', async (req, res) => {
  // load members, expenses and settlements
  const [members, expenses, settlements] = await Promise.all([
    Member.find({ houseId: req.houseId, active: true, deleted: false }),
    Expense.find({ houseId: req.houseId, deleted: false }),
    Settlement.find({ houseId: req.houseId, deleted: false }),
  ]);

  // send calculated balances
  return res.json(calculateBalances(members, expenses, settlements));
});

module.exports = router;