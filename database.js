const mongoose = require("mongoose");

let isConnected = false;

async function connectDB() {
  if (isConnected) {
    return mongoose.connection;
  }

  const uri = process.env.MONGO_URI;

  if (!uri) {
    throw new Error("La variable MONGO_URI no esta definida.");
  }

  await mongoose.connect(uri, {
    autoIndex: true,
    serverSelectionTimeoutMS: 5000
  });

  isConnected = true;
  console.log("MongoDB conectado");

  return mongoose.connection;
}

module.exports = connectDB;
