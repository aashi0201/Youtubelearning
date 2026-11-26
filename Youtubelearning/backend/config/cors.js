const env = require("./env");

function getAllowedOrigins() {
  return String(env.CORS_ORIGINS || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
}

function isAllowedOrigin(origin) {
  // Allow requests with no origin (like mobile apps, curl, postman)
  if (!origin) {
    return true;
  }

  const allowedOrigins = getAllowedOrigins();

  // Allow explicit CORS_ORIGINS match
  if (allowedOrigins.includes(origin)) {
    return true;
  }

  // Allow FRONTEND_URL if set
  if (env.FRONTEND_URL && origin === String(env.FRONTEND_URL).trim().replace(/\/+$/, "")) {
    return true;
  }

  // Allow StudyForge production & preview domains (*.studyforge.in, studyforge.in)
  if (/^https?:\/\/(?:[a-zA-Z0-9_-]+\.)*studyforge\.in$/.test(origin)) {
    return true;
  }

  // Allow Vercel preview & production deployments (*.vercel.app)
  if (/^https:\/\/[a-zA-Z0-9._-]+\.vercel\.app$/.test(origin)) {
    return true;
  }

  // Allow any localhost origin in development (e.g., http://localhost:5173, http://localhost:5174)
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
    return true;
  }

  return false;
}

function corsOrigin(origin, callback) {
  if (isAllowedOrigin(origin)) {
    callback(null, true);
    return;
  }

  console.warn(`[CORS] Blocked request from origin: ${origin}`);
  callback(new Error(`CORS blocked origin: ${origin}`));
}

module.exports = {
  corsOrigin,
  isAllowedOrigin,
  getAllowedOrigins,
};
