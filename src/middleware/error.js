// Everything that reaches this point is a real failure: a thrown error or a
// rejected promise. Answer with the same error shape as the rest of the API.
function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  // Mongoose says "ValidationError" when a value does not fit the schema
  // (an unknown enum value, for example). That is a user mistake, not a crash.
  if (err.name === 'ValidationError') {
    const fields = {};
    for (const [field, detail] of Object.entries(err.errors)) {
      fields[field] = detail.message;
    }
    return res.status(400).json({
      error: 'validation_failed',
      message: 'Some fields need fixing',
      fields,
    });
  }

  // express.json() throws this when the body is not valid JSON.
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: 'validation_failed',
      message: 'The request body is not valid JSON',
    });
  }

  console.error('Unhandled error:', err);
  return res.status(500).json({
    error: 'server_error',
    message: 'Something went wrong on the server. Try again.',
  });
}

// No route matched the request.
function notFound(req, res) {
  return res.status(404).json({
    error: 'not_found',
    message: `No route for ${req.method} ${req.originalUrl}`,
  });
}

module.exports = { errorHandler, notFound };