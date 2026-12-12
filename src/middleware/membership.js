const Member = require('../models/Member');

// Blocks every /houses/:hid/... route for people who are not in that house.
// Loaded once per request, so nested routers can reuse it for free.
async function requireMember(req, res, next) {
  if (req.member) return next();

  // find active member record
  const member = await Member.findOne({
    houseId: req.params.hid,
    userId: req.userId,
    active: true,
    deleted: false,
  });

  // reject non members
  if (!member) {
    return res.status(403).json({
      error: 'forbidden',
      message: 'You are not a member of this house',
    });
  }

  // attach member to request
  req.member = member;
  req.houseId = member.houseId;
  return next();
}

// Runs after requireMember, so req.member always exists here.
function requireAdmin(req, res, next) {
  // reject non admin members
  if (req.member.role !== 'admin') {
    return res.status(403).json({
      error: 'forbidden',
      message: 'Only a house admin can do this',
    });
  }
  return next();
}

// export membership checks
module.exports = { requireMember, requireAdmin };