require("dotenv").config();

const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");

const connectDB = require("./config/database");
const { reponseErreur } = require("./utils/apiResponse");

const territoiresRoutes = require("./routes/territoires");
const entitesRoutes = require("./routes/entitesAdministratives");
const communesRoutes = require("./routes/communes");
const statistiquesRoutes = require("./routes/statistiques");
const securiteRoutes = require("./routes/securite");
const demographieRoutes = require("./routes/demographie");

const app = express();

const originesAutorisees = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  ...(process.env.FRONTEND_URL || "")
    .split(",")
    .map(url => url.trim().replace(/\/+$/, ""))
    .filter(Boolean)
];

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || originesAutorisees.includes(origin)) {
      return callback(null, true);
    }

    return callback(new Error("Origine CORS non autorisée."));
  }
}));

app.use(express.json({ limit: "1mb" }));

app.get("/", (req, res) => {
  return res.json({
    application: "France Réelle",
    message: "API opérationnelle",
    version: "1.0.0"
  });
});

app.get("/api/health", (req, res) => {
  return res.json({
    status: mongoose.connection.readyState === 1
      ? "ok"
      : "disconnected",
    database: mongoose.connection.name || null
  });
});

app.use("/api/territoires", territoiresRoutes);
app.use("/api/entites-administratives", entitesRoutes);
app.use("/api/communes", communesRoutes);
app.use("/api/statistiques", statistiquesRoutes);
app.use("/api/securite", securiteRoutes);
app.use("/api/demographie", demographieRoutes);

// Route inconnue
app.use((req, res) => {
  return reponseErreur(
    res,
    404,
    "ROUTE_INTROUVABLE",
    "Route introuvable."
  );
});

// Gestionnaire global des erreurs
app.use((err, req, res, next) => {
  console.error(err);

  if (res.headersSent) {
    return next(err);
  }

  return reponseErreur(
    res,
    500,
    "ERREUR_INTERNE",
    "Une erreur interne est survenue."
  );
});

const PORT = process.env.PORT || 3000;

async function startServer() {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log(`France Réelle API : http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error(
      "Impossible de démarrer le serveur :",
      error.message
    );

    process.exit(1);
  }
}

startServer();

module.exports = app;
