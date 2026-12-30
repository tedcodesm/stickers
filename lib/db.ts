import dns from "node:dns";
import mongoose from "mongoose";

const LOOPBACK_DNS = new Set(["127.0.0.1", "::1", "127.0.0.53"]);
const PUBLIC_DNS = ["1.1.1.1", "8.8.8.8"];

function ensureSrvDns(uri: string) {
  if (!uri.startsWith("mongodb+srv://")) return;
  const servers = dns.getServers();
  if (servers.length === 0 || servers.every((s) => LOOPBACK_DNS.has(s))) {
    dns.setServers(PUBLIC_DNS);
  }
}

function isSrvDnsError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const e = error as { syscall?: string; code?: string; message?: string };
  const haystack = `${e.syscall || ""} ${e.code || ""} ${e.message || ""}`;
  return /querySrv|queryTxt/i.test(haystack);
}

// Use a cached connection to avoid multiple connections in development (hot reload)
interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

declare global {
  var mongoose: MongooseCache;
}

const cached: MongooseCache = global.mongoose || { conn: null, promise: null };
global.mongoose = cached;

async function connectWithSrvRetry(
  uri: string,
  opts: mongoose.ConnectOptions
): Promise<typeof mongoose> {
  ensureSrvDns(uri);
  try {
    return await mongoose.connect(uri, opts);
  } catch (err) {
    if (uri.startsWith("mongodb+srv://") && isSrvDnsError(err)) {
      dns.setServers(PUBLIC_DNS);
      return await mongoose.connect(uri, opts);
    }
    throw err;
  }
}

async function dbConnect(): Promise<typeof mongoose> {
  if (cached.conn) {
    return cached.conn;
  }

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("Please define the MONGODB_URI environment variable in .env.local");
  }

  if (!cached.promise) {
    const opts = {
      bufferCommands: false,
      serverSelectionTimeoutMS: 8000,
    };
    cached.promise = connectWithSrvRetry(uri, opts);
  }

  try {
    cached.conn = await cached.promise;
  } catch (e) {
    cached.promise = null;
    throw e;
  }

  return cached.conn;
}

export default dbConnect;
