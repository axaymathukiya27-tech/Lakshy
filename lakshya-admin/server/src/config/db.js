const mongoose = require('mongoose');
const logger = require('../utils/logger');

const connectDB = async () => {
  const uri = process.env.MONGODB_URI || process.env.MONGO_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not configured');
  }

  let retries = 5;
  while (retries) {
    try {
      await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 5000,
      });
      logger.info('MongoDB connected successfully');
      return;
    } catch (err) {
      retries -= 1;
      logger.error(`MongoDB connection failed. Retries left: ${retries}`, { error: err.message });
      if (!retries) throw err;
      await new Promise((res) => setTimeout(res, 3000));
    }
  }
};

module.exports = connectDB;
