const express = require('express');
const authRoutes = require('./auth');
const houseRoutes = require('./houses');

const router = express.Router();

router.use('/auth', authRoutes);
router.use('/houses', houseRoutes);

module.exports = router;