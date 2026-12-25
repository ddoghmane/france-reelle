const express = require("express");
const controller = require("../controllers/entiteAdministrativeController");

const router = express.Router();

router.get("/", controller.getEntites);
router.get("/:code", controller.getEntiteByCode);

module.exports = router;
