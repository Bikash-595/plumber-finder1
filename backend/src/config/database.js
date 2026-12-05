import mongoose from "mongoose";

// A remote database (MongoDB Atlas) costs a network round trip per query, and every new connection several more
// (TLS + authentication). A public profile runs ~35 queries at once, so the pool keeps connections open and
// warm instead of opening them on demand, and opens several at a time when it must grow.
// Traffic is compressed (zlib is built into the driver), which helps most with large text fields.
// Each value can be tuned from the environment.
const number = (name, fallback) => (Number.isFinite(Number(process.env[name])) && process.env[name] !== "" && process.env[name] !== undefined ? Number(process.env[name]) : fallback);

export const connectionOptions = () => ({
  minPoolSize: number("MONGODB_MIN_POOL", 20),
  maxPoolSize: number("MONGODB_MAX_POOL", 50),
  maxConnecting: number("MONGODB_MAX_CONNECTING", 10),
  // Idle connections are kept (they would otherwise be re-opened, at full cost, on the next busy moment).
  maxIdleTimeMS: number("MONGODB_MAX_IDLE_MS", 10 * 60_000),
  serverSelectionTimeoutMS: number("MONGODB_SELECTION_TIMEOUT_MS", 15_000),
  compressors: ["zlib"],
});

export async function connectDatabase() {
  const connectionString = process.env.MONGODB_URI;
  if (!connectionString) throw new Error("MONGODB_URI is required. Copy backend/.env.example to backend/.env and set it.");
  await mongoose.connect(connectionString, connectionOptions());
  console.log(`MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
}
