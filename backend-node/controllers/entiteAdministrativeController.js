const EntiteAdministrative = require("../models/EntiteAdministrative");
const Territoire = require("../models/Territoire");

const TYPES_ENTITES = [
  "region",
  "departement",
  "collectivite",
  "province",
  "circonscription",
  "autre"
];

const NATURES_ZONAGE = ["CDM", "DIS", "CIR", "CPT"];

async function getEntites(req, res) {
  const filtre = {};

  // Filtrage par type administratif
  if (req.query.type) {
    if (!TYPES_ENTITES.includes(req.query.type)) {
      return res.status(400).json({
        message: "Type d'entité administrative invalide.",
        typesAcceptes: TYPES_ENTITES
      });
    }

    filtre.type = req.query.type;
  }

  // Filtrage par territoire
  if (req.query.territoire) {
    const territoire = await Territoire.findOne({
      code: req.query.territoire
    }).lean();

    if (!territoire) {
      return res.status(404).json({
        message: "Territoire introuvable."
      });
    }

    filtre.territoire = territoire._id;
  }

  // Filtrage par nature de zonage COMER
  if (req.query.natureZonage) {
    if (!NATURES_ZONAGE.includes(req.query.natureZonage)) {
      return res.status(400).json({
        message: "Nature de zonage invalide.",
        naturesAcceptees: NATURES_ZONAGE
      });
    }

    filtre.natureZonage = req.query.natureZonage;
  }

  const entites = await EntiteAdministrative.find(filtre)
    .populate("territoire", "code nom statut")
    .populate("parent", "code nom type natureZonage")
    .sort({ nom: 1 })
    .lean();

  res.json({
    total: entites.length,
    filtres: {
      type: req.query.type || null,
      territoire: req.query.territoire || null,
      natureZonage: req.query.natureZonage || null
    },
    data: entites
  });
}

async function getEntiteByCode(req, res) {
  const filtre = {
    code: req.params.code
  };

  // Le code du territoire permet de préciser la recherche.
  if (req.query.territoire) {
    const territoire = await Territoire.findOne({
      code: req.query.territoire
    }).lean();

    if (!territoire) {
      return res.status(404).json({
        message: "Territoire introuvable."
      });
    }

    filtre.territoire = territoire._id;
  }

  if (req.query.type) {
    if (!TYPES_ENTITES.includes(req.query.type)) {
      return res.status(400).json({
        message: "Type d'entité administrative invalide.",
        typesAcceptes: TYPES_ENTITES
      });
    }

    filtre.type = req.query.type;
  }

  const correspondances = await EntiteAdministrative.find(filtre)
    .populate("territoire", "code nom statut")
    .populate("parent", "code nom type natureZonage")
    .limit(2)
    .lean();

  if (correspondances.length === 0) {
    return res.status(404).json({
      message: "Entité administrative introuvable."
    });
  }

  if (correspondances.length > 1) {
    return res.status(409).json({
      message: "Plusieurs entités possèdent ce code. Précisez le territoire avec ?territoire=CODE.",
      code: req.params.code
    });
  }

  res.json(correspondances[0]);
}

module.exports = {
  getEntites,
  getEntiteByCode
};
