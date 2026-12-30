const path = require("node:path");
const { randomBytes } = require("node:crypto");
const express = require("express");
const connect = require("./connection");
require("dotenv").config({ path: path.join(__dirname, ".env") });
process.env.JWT_TOKEN ||= randomBytes(32).toString("hex");

const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "64kb" }));
app.use("/api", (req, res, next) => {
  res.set("Cache-Control", "no-store");
  if (req.get("Sec-Fetch-Site") === "cross-site") return res.sendStatus(403);
  next();
});
app.use("/api/v1/auth", require("./routes/auth.route"));
app.use("/api/v1/income", require("./routes/income.route"));
app.use("/api/v1/expense", require("./routes/expense.route"));
app.use("/api/v1/dashboard", require("./routes/dashboard.route"));
app.use("/api", (req, res) => res.status(404).json({ message: "Unknown endpoint." }));
app.use("/uploads", express.static(path.join(__dirname, "uploads"), {
  setHeaders: res => {
    res.set("X-Content-Type-Options", "nosniff");
    res.set("Content-Security-Policy", "default-src 'none'");
  }
}));

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const code = err.code === 11000 ? 409 : err.statusCode || (err.name === "MulterError" ? 400 : 500);
  if (code === 500) console.error(err.name, "request failed");
  res.status(code).json({ message: code === 409 ? "This account already exists."
    : code >= 500 ? "Could not complete your request. Please try again." : err.message });
});

async function start() {
  const local = process.argv.includes("--local");
  await connect(local ? undefined : process.env.MONGO_URI || undefined);
  if (process.argv.includes("--dev")) {
    const { createServer } = await import("../frontend/node_modules/vite/dist/node/index.js");
    const vite = await createServer({
      root: path.join(__dirname, "../frontend"), server: { middlewareMode: true }
    });
    app.use(vite.middlewares);
  } else {
    const dist = path.join(__dirname, "../frontend/dist");
    app.use(express.static(dist));
    app.get("*", (req, res) => res.sendFile(path.join(dist, "index.html")));
  }
  const port = process.env.PORT || 8080;
  app.listen(port, "127.0.0.1", () => console.log("Finora running at http://127.0.0.1:" + port));
}

if (require.main === module) start().catch(err => {
  console.error("Startup failed:", err.name, "Check MongoDB and the frontend build.");
  process.exit(1);
});
module.exports = app;
