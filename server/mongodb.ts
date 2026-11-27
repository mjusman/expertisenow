import mongoose from "mongoose";
import { ENV } from "./_core/env";

let connectionPromise: Promise<void> | null = null;

/**
 * Connect to MongoDB. Idempotent and safe to call concurrently.
 */
export async function connectDatabase(): Promise<void> {
  if (mongoose.connection.readyState === 1) return;

  if (!connectionPromise) {
    connectionPromise = mongoose
      .connect(ENV.mongodbUri, { serverSelectionTimeoutMS: 10000 })
      .then(() => {
        console.log("[Database] Connected to MongoDB");
      })
      .catch(error => {
        console.error("[Database] Failed to connect to MongoDB:", error);
        throw error;
      })
      .finally(() => {
        connectionPromise = null;
      });
  }

  await connectionPromise;
}

/**
 * Ensure the DB is connected before running a query. Call at the start of any
 * procedure that touches the database.
 */
export async function ensureDb(): Promise<void> {
  await connectDatabase();
}

export function getDb() {
  return mongoose.connection.db;
}

export default mongoose;
