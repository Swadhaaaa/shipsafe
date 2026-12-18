import mongoose from 'mongoose';

export async function connectDatabase(uri) {
  if (!uri) throw new Error('MONGODB_URI is missing. Copy .env.example to .env and fill it in.');
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
}

export function disconnectDatabase() {
  return mongoose.disconnect();
}
