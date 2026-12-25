const EntiteAdministrative = require("../models/EntiteAdministrative");

async function getEntites(req, res) {
  const filtre = {};

  if (req.query.type) {
    filtre.type = req.query.type;
  }

  const entites = await EntiteAdministrative.find(filtre)
    .populate("territoire", "code nom statut")
    .populate("parent", "code nom type")
    .sort({ nom: 1 })
    .lean();

  res.json({
    total: entites.length,
    data: entites
  });
}

async function getEntiteByCode(req, res) {
  const entite = await EntiteAdministrative.findOne({
    code: req.params.code
  })
    .populate("territoire", "code nom statut")
    .populate("parent", "code nom type")
    .lean();

  if (!entite) {
    return res.status(404).json({
      message: "Entité administrative introuvable."
    });
  }

  res.json(entite);
}

module.exports = {
  getEntites,
  getEntiteByCode
};
