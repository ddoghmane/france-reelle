const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    message: "API France Réelle opérationnelle"
  });
});

app.get("/api/departements", (req, res) => {
  res.json([
    {
      code: "33",
      nom: "Gironde",
      population: 1660000
    },
    {
      code: "75",
      nom: "Paris",
      population: 2100000
    }
  ]);
});

const PORT = 3000;

app.listen(PORT, () => {
  console.log(`🚀 Serveur lancé sur le port ${PORT}`);
});
