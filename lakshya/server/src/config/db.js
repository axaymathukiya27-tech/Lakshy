import mongoose from 'mongoose';
import logger from './logger.js';
// dns.setServers(["1.1.1.1"]) // Commented out for production; can cause issues on cloud platforms.

let isConnected = false;

const connectDB = async () => {
  if (isConnected) return;

  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 10000,
    });
    isConnected = true;
    logger.info(`MongoDB Atlas connected: ${conn.connection.host}`);
  } catch (err) {
    logger.error('MongoDB connection failed', err);
    process.exit(1);
  }
};

export default connectDB;
