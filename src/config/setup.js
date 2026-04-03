const mongoose = require("mongoose");

// Uses a real local MongoDB or MONGO_TEST_URI env var
// Falls back to in-memory mock via jest mock if neither available
const TEST_URI = process.env.MONGO_TEST_URI || "mongodb://127.0.0.1:27017/finance_test";

const connect = async () => {
  await mongoose.connect(TEST_URI, { serverSelectionTimeoutMS: 5000 });
};

const disconnect = async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
};

const clearDatabase = async () => {
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany({});
  }
};

module.exports = { connect, disconnect, clearDatabase };
