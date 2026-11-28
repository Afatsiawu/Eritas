const { MongoClient, ServerApiVersion } = require('mongodb');
require('dotenv').config();

// Legacy MongoDB connectivity check. The backend now uses PostgreSQL, so this
// script only runs when MONGODB_URI is provided explicitly.
const uri = process.env.MONGODB_URI;

if (!uri) {
  console.error('MONGODB_URI is not set. Skipping the legacy MongoDB connectivity test.');
  process.exit(1);
}

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});

async function run() {
  try {
    console.log("Connecting...");
    await client.connect();
    await client.db("admin").command({ ping: 1 });
    console.log("Pinged your deployment. You successfully connected to MongoDB!");
  } catch (err) {
    console.error("Connection failed:", err);
  } finally {
    await client.close();
  }
}
run();
