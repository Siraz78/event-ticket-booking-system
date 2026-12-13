const express = require("express");
const cors = require("cors");
const { getDatabase } = require("./config/database");
const authRoutes = require("./routes/authRoutes");

function createApp() {
  getDatabase();

  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  app.use("/api/auth", authRoutes);

  app.use((req, res) => {
    res.status(404).json({ error: "Route not found" });
  });

  return app;
}

module.exports = createApp;
