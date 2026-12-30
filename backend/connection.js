const mongoose = require("mongoose");
const { localUri, initialize } = require("../database");

async function connectMongoDb(url = localUri, { setup = url === localUri } = {}) {
  // Local collection creation is explicit so indexes and validators are ready before the first write.
  await mongoose.connect(url, {
    autoCreate: !setup,
    autoIndex: !setup,
    serverSelectionTimeoutMS: 5000
  });
  if (setup) await initialize(mongoose.connection.db);
  return mongoose.connection;
}

module.exports = connectMongoDb;
