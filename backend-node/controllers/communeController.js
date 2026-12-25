const Commune = require("../models/Commune");

async function getCommunes(req, res) {
  const filtre = {};

  if (req.query.territoire) {
    const Territoire = require("../models/Territoire");

    const territoire = await Territoire.findOne({
      code: req.query.territoire
    });

    if (!territoire) {
      return res.status(404).json({
        message: "Territoire introuvable."
      });
    }

    filtre.territoire = territoire._id;
  }

  const communes = await Commune.find(filtre)
    .populate("territoire", "code nom statut")
    .populate("entiteAdministrative", "code nom type")
    .sort({ nom: 1 })
    .limit(500)
    .lean();

  res.json({
    total: communes.length,
    limite: 500,
    data: communes
  });
}

async function getCommuneByCode(req, res) {
  const commune = await Commune.findOne({
    code: req.params.code
  })
    .populate("territoire", "code nom statut")
    .populate("entiteAdministrative", "code nom type")
    .lean();

  if (!commune) {
    return res.status(404).json({
      message: "Commune introuvable."
    });
  }

  res.json(commune);
}

module.exports = {
  getCommunes,
  getCommuneByCode
};
