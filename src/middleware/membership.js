const Member = require('../models/Member');

// Blocks every /houses/:hid/... route for people who are not in that house.
// Loaded once per request, so nested routers can reuse it for free.
async function requireMember(req, res, next) {
  if (req.member) return next();

  const member = await Member.findOne({
    houseId: req.params.hid,
    userId: req.userId,
    active: true,
    deleted: false,
  });

  if (!member) {
    return res.status(403).json({
      error: 'forbidden',
      message: 'You are not a member of this house',
    });
  }

  req.member = member;
  req.houseId = member.houseId;
  return next();
}

module.exports = { requireMember };