const jwt = require('jsonwebtoken');

// Every protected route needs a valid "Authorization: Bearer <jwt>" header.
// On success we only keep the user id; the route loads what else it needs.
function requireAuth(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({
      error: 'unauthorized',
      message: 'Send an Authorization: Bearer <token> header',
    });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = payload.sub;
    return next();
  } catch (err) {
    return res.status(401).json({
      error: 'unauthorized',
      message: 'Your session expired. Log in again.',
    });
  }
}

module.exports = requireAuth;