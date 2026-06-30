const mongoose = require('mongoose');

// Connects to MongoDB using the URI from environment variables.
// If the connection fails, we stop the server immediately rather than
// letting it run in a broken state (fail-fast principle).
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB connected successfully');
  } catch (error) {
    console.error('MongoDB connection failed:', error.message);
    process.exit(1);
  }
};

module.exports = connectDB;
