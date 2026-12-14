import { MongoClient } from 'mongodb';
import { resolveMongoUri } from './utils/mongo-uri.js';

// Env-gated: uses MONGODB_URI, or builds the URI from MONGO_ROOT_USERNAME /
// MONGO_ROOT_PASSWORD (see .env.example). No hardcoded credentials.
const uri = resolveMongoUri();

async function testConnection() {
  const client = new MongoClient(uri, {
    connectTimeoutMS: 5000,
    serverSelectionTimeoutMS: 5000,
  });
  
  try {
    console.log('Testing MongoDB connection...');
    await client.connect();
    console.log('✅ Connected successfully!');
    
    const db = client.db('metadata-editor');
    const result = await db.admin().ping();
    console.log('✅ Ping successful:', result);
    
    await client.close();
    console.log('✅ Connection closed');
  } catch (error) {
    console.error('❌ Connection failed:', error.message);
  }
}

testConnection();
