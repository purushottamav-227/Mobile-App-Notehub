import mongoose from 'mongoose';
import { env } from './env';

let databaseReady = false;

export async function connectDatabase() {
  mongoose.set('strictQuery', true);
  try {
    await mongoose.connect(env.MONGODB_URI, {
      autoIndex: env.NODE_ENV !== 'production'
    });
    databaseReady = true;
  } catch (error) {
    databaseReady = false;
    console.warn('MongoDB unavailable, starting with in-memory fallback.', error);
  }
}

export function isDatabaseReady() {
  return databaseReady;
}
