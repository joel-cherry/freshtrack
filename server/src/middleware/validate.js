const ApiError = require('../utils/ApiError');

function formatIssues(issues) {
  return issues.map((issue) => ({
    field: issue.path.join('.') || undefined,
    message: issue.message,
  }));
}

/**
 * Validates (and coerces) part of the request against a Zod schema.
 * Express 5 makes req.query read-only, so parsed values are stored on
 * req.valid[source] and handlers read from there.
 */
function validate(schema, source = 'body') {
  return (req, _res, next) => {
    const result = schema.safeParse(req[source] ?? {});
    if (!result.success) {
      return next(ApiError.badRequest('Validation failed', formatIssues(result.error.issues)));
    }
    req.valid = { ...req.valid, [source]: result.data };
    return next();
  };
}

module.exports = { validate, formatIssues };
