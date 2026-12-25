const express = require("express");
const controller = require("../controllers/communeController");

const router = express.Router();

router.get("/", controller.getCommunes);
router.get("/:code", controller.getCommuneByCode);

module.exports = router;
