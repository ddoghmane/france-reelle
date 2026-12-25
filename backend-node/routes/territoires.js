const express = require("express");
const controller = require("../controllers/territoireController");

const router = express.Router();

router.get("/", controller.getTerritoires);
router.get("/:code", controller.getTerritoireByCode);

module.exports = router;
