const express = require("express");
const controller = require("../controllers/statistiqueController");

const router = express.Router();

router.get("/", controller.getStatistiquesGlobales);
router.get("/commune/:code", controller.getStatistiquesCommune);
router.get("/departement/:code", controller.getStatistiquesDepartement);
router.get("/region/:code", controller.getStatistiquesRegion);

module.exports = router;
