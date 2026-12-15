const jwt = require('jsonwebtoken');

// check bearer token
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