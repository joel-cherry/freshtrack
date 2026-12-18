const { Router } = require('express');
const { rateLimit } = require('express-rate-limit');
const env = require('../config/env');
const { validate } = require('../middleware/validate');
const { requireAuth } = require('../middleware/auth');
const schemas = require('../validators/auth.schema');
const auth = require('../controllers/auth.controller');

const router = Router();

// Slows down password guessing. Disabled in tests so suites can register freely.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip: () => env.isTest,
  message: { error: { message: 'Too many attempts, please try again in a few minutes' } },
});

router.post('/register', authLimiter, validate(schemas.register), auth.register);
router.post('/login', authLimiter, validate(schemas.login), auth.login);
router.get('/me', requireAuth, auth.me);

module.exports = router;
