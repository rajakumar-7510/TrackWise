import mongoose from 'mongoose';

let memoryServer = null;

const isLocalMongoUri = (uri) =>
  /^mongodb:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?\//i.test(uri);

const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/trackwise';
  const localFallbackAllowed =
    process.env.NODE_ENV !== 'production' && isLocalMongoUri(mongoUri);

  try {
    const conn = await mongoose.connect(
      mongoUri,
      localFallbackAllowed ? { serverSelectionTimeoutMS: 3000 } : undefined
    );
    console.log(`MongoDB Connected: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    if (!localFallbackAllowed) {
      console.error(`MongoDB Connection Error: ${error.message}`);
      process.exit(1);
    }

    console.warn(
      `Local MongoDB unavailable at ${mongoUri}. Starting embedded MongoDB fallback.`
    );

    try {
      const { MongoMemoryServer } = await import('mongodb-memory-server');
      memoryServer = await MongoMemoryServer.create();
      const conn = await mongoose.connect(memoryServer.getUri());
      console.log(`Embedded MongoDB Connected: ${conn.connection.host}`);
      return conn;
    } catch (fallbackError) {
      console.error(`MongoDB Connection Error: ${fallbackError.message}`);
      process.exit(1);
    }
  }
};

export const closeDB = async () => {
  await mongoose.connection.close();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
};

export default connectDB;
