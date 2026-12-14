// MongoDB initialization script
// Runs only on FIRST init of an empty data volume. Credentials come from the
// container environment (see .env / docker-compose.yml), with safe fallbacks.
const dbName = process.env.MONGO_INITDB_DATABASE || 'metadata-editor';
const appUser = process.env.MONGO_APP_USERNAME || 'metadata_user';
const appPass = process.env.MONGO_APP_PASSWORD || 'metadata_pass';

db = db.getSiblingDB(dbName);

// Create the database user
db.createUser({
  user: appUser,
  pwd: appPass,
  roles: [
    {
      role: 'readWrite',
      db: 'metadata-editor'
    }
  ]
});

// Create collections and indexes
db.createCollection('records');
db.records.createIndex({ "id": 1 }, { unique: true });
db.records.createIndex({ "metadata.title": "text", "metadata.authors": "text" });

print('MongoDB initialized successfully for metadata-editor');
