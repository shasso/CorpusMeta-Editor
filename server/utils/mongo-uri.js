// Resolves the MongoDB connection URI WITHOUT any hardcoded credentials.
//
// Resolution order (env-gated):
//   1. MONGODB_URI            — full connection string (docker-compose always sets this)
//   2. MONGO_ROOT_USERNAME + MONGO_ROOT_PASSWORD — used when running the server
//      outside Docker (e.g. `node server/index.js` on the host); source these
//      from the git-ignored `.env` (see `.env.example`).
//
// If no credentials are present in the environment the process exits immediately
// with a clear message — a missing secret must be loud, never silently defaulted.
export function resolveMongoUri({
  host = process.env.MONGO_HOST || 'localhost',
  port = process.env.MONGO_PORT || 27017,
  database = process.env.MONGO_INITDB_DATABASE || 'metadata-editor'
} = {}) {
  if (process.env.MONGODB_URI) {
    return process.env.MONGODB_URI;
  }

  const username = process.env.MONGO_ROOT_USERNAME;
  const password = process.env.MONGO_ROOT_PASSWORD;

  if (!username || !password) {
    console.error('❌ MongoDB credentials are not configured.');
    console.error('   Set MONGODB_URI, or MONGO_ROOT_USERNAME + MONGO_ROOT_PASSWORD');
    console.error('   in the environment (copy .env.example to .env and fill it in).');
    process.exit(1);
  }

  // encodeURIComponent so special characters in passwords cannot break the URI.
  return `mongodb://${encodeURIComponent(username)}:${encodeURIComponent(password)}@${host}:${port}/${database}?authSource=admin`;
}