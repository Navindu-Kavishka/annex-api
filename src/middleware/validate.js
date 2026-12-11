const { validationResult } = require('express-validator');

// Runs after a list of express-validator rules. Turns the first message per
// field into the error shape the Flutter app already knows how to show.
function checkValidation(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  const fields = {};
  for (const error of result.array()) {
    if (!fields[error.path]) fields[error.path] = error.msg;
  }

  return res.status(400).json({
    error: 'validation_failed',
    message: 'Some fields need fixing',
    fields,
  });
}

module.exports = checkValidation;