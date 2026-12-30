const express = require("express");
const controller = require("../controllers/demographieController");

const router = express.Router();

router.get("/france/:code", controller.getDemographieFrance);
router.get("/region/:code", controller.getDemographieRegion);
router.get("/departement/:code", controller.getDemographieDepartement);
router.get("/commune/:code", controller.getDemographieCommune);

module.exports = router;
