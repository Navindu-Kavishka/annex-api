const express = require('express');
const House = require('../models/House');
const Member = require('../models/Member');
const Expense = require('../models/Expense');
const Settlement = require('../models/Settlement');
const Chore = require('../models/Chore');
const ChoreLog = require('../models/ChoreLog');
const ShoppingItem = require('../models/ShoppingItem');
const Issue = require('../models/Issue');
const { requireMember } = require('../middleware/membership');

// router for house changes
const router = express.Router({ mergeParams: true });

// members only
router.use(requireMember);

// get changes since last sync
router.get('/', async (req, res) => {
  // parse since date
  let since = null;
  if (req.query.since) {
    since = new Date(req.query.since);
    // reject invalid date
    if (Number.isNaN(since.getTime())) {
      return res.status(400).json({
        error: 'validation_failed',
        message: 'Some fields need fixing',
        fields: { since: 'Use an ISO date such as 2026-12-04T10:00:00.000Z' },
      });
    }
  }

  // read server time first
  const serverTime = new Date().toISOString();
  // current house id
  const houseId = req.houseId;

  // filter by updated time
  function onlyChangedSince(filter) {
    return since ? { ...filter, updatedAt: { $gt: since } } : filter;
  }

  // load all changed records
  const [house, members, expenses, settlements, chores, choreLogs, shoppingItems, issues] =
    await Promise.all([
      House.findOne({ _id: houseId }), // always send house name
      Member.find(onlyChangedSince({ houseId })),
      Expense.find(onlyChangedSince({ houseId })),
      Settlement.find(onlyChangedSince({ houseId })),
      Chore.find(onlyChangedSince({ houseId })),
      ChoreLog.find(onlyChangedSince({ houseId })),
      ShoppingItem.find(onlyChangedSince({ houseId })),
      Issue.find(onlyChangedSince({ houseId })),
    ]);

  // send changes with server time
  return res.json({
    serverTime,
    house,
    members,
    expenses,
    settlements,
    chores,
    choreLogs,
    shoppingItems,
    issues,
  });
});

// export router
module.exports = router;