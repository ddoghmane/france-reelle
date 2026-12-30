const express = require("express");
const controller = require("../controllers/securiteController");

const router = express.Router();

router.get("/departement/:code", controller.getSecuriteDepartement);

module.exports = router;
