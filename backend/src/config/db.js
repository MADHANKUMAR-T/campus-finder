import mongoose from 'mongoose';
import path from 'path';
import { fileURLToPath } from 'url';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { env } from './env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const LOCAL_MONGO_CACHE = path.resolve(__dirname, '../../.cache/mongodb-binaries');

let memoryServer = null;
let dbMode = 'unconnected';

export async function connectDatabase() {
  if (env.mongodbUri) {
    await mongoose.connect(env.mongodbUri);
    dbMode = 'external-mongodb';
    console.log(`[DB] Connected to external MongoDB (${mongoose.connection.name})`);
    return { mode: dbMode };
  }

  if (env.isProd) {
    throw new Error('MONGODB_URI is required in production.');
  }

  memoryServer = await MongoMemoryServer.create({
    binary: {
      downloadDir: LOCAL_MONGO_CACHE,
    },
    instance: {
      dbName: 'campus_finder_dev',
    },
  });
  const uri = memoryServer.getUri();
  await mongoose.connect(uri);
  dbMode = 'dev-memory-mongodb';
  console.log(`[DB] Development mode active: connected to isolated MongoMemoryServer (${uri})`);
  return { mode: dbMode };
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

export function getDatabaseMode() {
  return dbMode;
}
