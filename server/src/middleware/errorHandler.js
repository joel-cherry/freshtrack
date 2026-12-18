const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');
const env = require('../config/env');

function notFound(req, _res, next) {
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
}

/** Converts known error types into ApiErrors so the response shape is always the same. */
function normalize(err) {
  if (err instanceof ApiError) return err;

  // Malformed JSON body (thrown by express.json()).
  if (err.type === 'entity.parse.failed') {
    return ApiError.badRequest('Request body is not valid JSON');
  }
  if (err.type === 'entity.too.large') {
    return new ApiError(413, 'Request body is too large');
  }
  if (err instanceof mongoose.Error.ValidationError) {
    const details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    return ApiError.badRequest('Validation failed', details);
  }
  if (err instanceof mongoose.Error.CastError) {
    return ApiError.badRequest(`Invalid value for ${err.path}`);
  }
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    return ApiError.conflict(`That ${field} is already in use`);
  }
  return null;
}

// Express recognises error handlers by their 4-argument signature.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, _req, res, _next) {
  const apiError = normalize(err);

  if (!apiError) {
    if (!env.isTest) console.error(err);
    return res.status(500).json({ error: { message: 'Something went wrong on our side' } });
  }

  const body = { error: { message: apiError.message } };
  if (apiError.details) body.error.details = apiError.details;
  return res.status(apiError.status).json(body);
}

module.exports = { notFound, errorHandler };
