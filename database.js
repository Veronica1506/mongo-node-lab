const mongoose = require("mongoose");
const dns = require("dns");

let isConnected = false;

async function connectDB() {
  if (isConnected) {
    return mongoose.connection;
  }

  const uri = process.env.MONGO_URI;

  if (!uri) {
    throw new Error("La variable MONGO_URI no esta definida.");
  }

  if (uri.startsWith("mongodb+srv://")) {
    dns.setServers(["8.8.8.8", "1.1.1.1"]);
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
