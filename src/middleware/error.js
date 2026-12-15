// handle server errors
function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  // handle schema validation error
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

  // handle invalid json body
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

// route not found
function notFound(req, res) {
  return res.status(404).json({
    error: 'not_found',
    message: `No route for ${req.method} ${req.originalUrl}`,
  });
}

module.exports = { errorHandler, notFound };