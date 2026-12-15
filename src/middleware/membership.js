const Member = require('../models/Member');

// require house membership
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

// read current member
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