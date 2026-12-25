const mongoose = require("mongoose");

async function connectDB() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error("La variable MONGODB_URI est absente.");
  }

  await mongoose.connect(uri);

  console.log("MongoDB connecté :", mongoose.connection.name);
}

module.exports = connectDB;
