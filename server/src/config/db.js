const mongoose = require('mongoose');

/**
 * Connects to MongoDB using Mongoose and attaches lifecycle event listeners.
 * @param {string} mongoUri - MongoDB connection string.
 * @returns {Promise<typeof mongoose>}
 */
async function connectDatabase(mongoUri) {
  if (!mongoUri) {
    throw new Error('MONGODB_URI is required to establish a database connection.');
  }

  mongoose.set('strictQuery', true);

  const connection = await mongoose.connect(mongoUri, {
    serverSelectionTimeoutMS: 5000,
  });

  return connection;
}

/**
 * Gracefully closes the active Mongoose connection.
 * @returns {Promise<void>}
 */
async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
}

module.exports = {
  connectDatabase,
  disconnectDatabase,
};
