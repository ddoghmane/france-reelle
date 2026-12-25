require("dotenv").config();

const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");

const connectDB = require("./config/database");

const territoiresRoutes = require("./routes/territoires");
const entitesRoutes = require("./routes/entitesAdministratives");
const communesRoutes = require("./routes/communes");

const app = express();

app.use(cors({
  origin: [
    "http://localhost:5173",
    "http://127.0.0.1:5173"
  ]
}));

app.use(express.json({ limit: "1mb" }));

app.get("/", (req, res) => {
  res.json({
    application: "France Réelle",
    message: "API opérationnelle",
    version: "1.0.0"
  });
});

app.get("/api/health", (req, res) => {
  res.json({
    status: mongoose.connection.readyState === 1
      ? "ok"
      : "disconnected",
    database: mongoose.connection.name || null
  });
});

app.use("/api/territoires", territoiresRoutes);
app.use("/api/entites-administratives", entitesRoutes);
app.use("/api/communes", communesRoutes);

app.use((req, res) => {
  res.status(404).json({
    message: "Route introuvable."
  });
});

app.use((err, req, res, next) => {
  console.error(err);

  res.status(500).json({
    message: "Une erreur interne est survenue."
  });
});

const PORT = process.env.PORT || 3000;

async function startServer() {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log(`France Réelle API : http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Impossible de démarrer le serveur :", error.message);
    process.exit(1);
  }
}

startServer();

module.exports = app;
