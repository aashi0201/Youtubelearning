const rateLimit = require("express-rate-limit");
const env = require("../config/env");

// Only skip rate-limiting when explicitly opted out (local dev) or in test runner.
// Do NOT skip for staging or any environment that is not explicitly test/disabled.
const shouldSkipRateLimit = (req) => {
  if (
    process.env.DISABLE_RATE_LIMIT === "true" ||
    process.env.NODE_ENV === "test"
  ) {
    return true;
  }
  return false;
};

// Slightly more permissive skip for health and root routes to avoid false positives
const shouldSkipGeneral = (req) => {
  if (shouldSkipRateLimit(req)) return true;
  if (req.path === "/api/health" || req.path === "/") return true;
  return false;
};

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.RATE_LIMIT_AUTH_MAX
    ? Number(process.env.RATE_LIMIT_AUTH_MAX)
    : 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    ok: false,
    error: "Too many auth requests. Please try again later.",
  },
  skip: shouldSkipRateLimit,
});

// Tighter limits for OTP and password-reset flows — most abuse-sensitive endpoints
const sensitiveActionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.RATE_LIMIT_SENSITIVE_MAX
    ? Number(process.env.RATE_LIMIT_SENSITIVE_MAX)
    : 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    ok: false,
    error: "Too many requests for this action. Please wait before trying again.",
  },
  skip: shouldSkipRateLimit,
});

const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.RATE_LIMIT_AI_MAX
    ? Number(process.env.RATE_LIMIT_AI_MAX)
    : 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    ok: false,
    error: "Too many AI requests. Please try again later.",
  },
  skip: shouldSkipRateLimit,
});

const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.RATE_LIMIT_GENERAL_MAX
    ? Number(process.env.RATE_LIMIT_GENERAL_MAX)
    : 1000,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    ok: false,
    error: "Too many requests. Please slow down.",
  },
  skip: shouldSkipGeneral,
});

module.exports = {
  authLimiter,
  sensitiveActionLimiter,
  aiLimiter,
  generalLimiter,
};