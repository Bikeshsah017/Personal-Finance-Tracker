const connect = require("../backend/connection");
const { localUri, status } = require("./index");

async function run() {
  const command = process.argv[2];
  if (!["setup", "status"].includes(command)) throw new Error("Use setup or status.");
  const connection = await connect(localUri, { setup: command === "setup" });
  try {
    const rows = await status(connection.db);
    console.log("Local MongoDB database", connection.name);
    console.table(rows);
    if (rows.some(row => !row.validation || !row.indexed)) {
      console.error("Database setup is incomplete. Run npm run db:setup.");
      process.exitCode = 1;
    }
  } finally {
    await connection.close();
  }
}

run().catch(error => {
  console.error("Local database check failed.", error.message);
  process.exit(1);
});
