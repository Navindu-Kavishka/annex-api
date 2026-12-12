const express = require('express');
const authRoutes = require('./auth');
const houseRoutes = require('./houses');
const memberRoutes = require('./members');
const shoppingRoutes = require('./shopping');
const issueRoutes = require('./issues');
const settlementRoutes = require('./settlements');
const expenseRoutes = require('./expenses');
const choreRoutes = require('./chores');
const balanceRoutes = require('./balances');
const changeRoutes = require('./changes');

const router = express.Router();

router.use('/auth', authRoutes);
router.use('/houses', houseRoutes);

// Everything inside one house. Each of these routers starts with requireMember,
// so a stranger gets 403 before any handler runs.
router.use('/houses/:hid/members', memberRoutes);
router.use('/houses/:hid/shopping-items', shoppingRoutes);
router.use('/houses/:hid/issues', issueRoutes);
router.use('/houses/:hid/settlements', settlementRoutes);
router.use('/houses/:hid/expenses', expenseRoutes);
router.use('/houses/:hid/chores', choreRoutes);
router.use('/houses/:hid/balances', balanceRoutes);
router.use('/houses/:hid/changes', changeRoutes);

module.exports = router;