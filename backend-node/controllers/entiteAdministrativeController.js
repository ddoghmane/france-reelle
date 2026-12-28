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

const LIMITE_PAR_DEFAUT = 100;
const LIMITE_MAXIMALE = 500;

function lireParametreEntier(valeur, defaut) {
  if (valeur === undefined) return defaut;
  if (typeof valeur !== "string" || !/^[1-9]\d*$/.test(valeur)) {
    return null;
  }

  const nombre = Number(valeur);
  return Number.isSafeInteger(nombre) ? nombre : null;
}

function validerType(type, res) {
  if (type && !TYPES_ENTITES.includes(type)) {
    res.status(400).json({
      message: "Type d'entité administrative invalide.",
      typesAcceptes: TYPES_ENTITES
    });
    return false;
  }

  return true;
}

async function getEntites(req, res) {
  const filtre = {};

  const page = lireParametreEntier(req.query.page, 1);
  const limit = lireParametreEntier(req.query.limit, LIMITE_PAR_DEFAUT);

  if (
    page === null ||
    limit === null ||
    limit > LIMITE_MAXIMALE ||
    !Number.isSafeInteger((page - 1) * limit)
  ) {
    return res.status(400).json({
      message: "Paramètres de pagination invalides.",
      pagination: {
        pageParDefaut: 1,
        limiteParDefaut: LIMITE_PAR_DEFAUT,
        limiteMaximale: LIMITE_MAXIMALE
      }
    });
  }

  if (!validerType(req.query.type, res)) return;

  if (req.query.type) {
    filtre.type = req.query.type;
  }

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

  if (req.query.natureZonage) {
    if (!NATURES_ZONAGE.includes(req.query.natureZonage)) {
      return res.status(400).json({
        message: "Nature de zonage invalide.",
        naturesAcceptees: NATURES_ZONAGE
      });
    }

    filtre.natureZonage = req.query.natureZonage;
  }

  const total = await EntiteAdministrative.countDocuments(filtre);
  const totalPages = Math.ceil(total / limit);
  const skip = (page - 1) * limit;

  const entites = await EntiteAdministrative.find(filtre)
    .populate("territoire", "code nom statut")
    .populate("parent", "code nom type natureZonage")
    .sort({ nom: 1, code: 1, type: 1 })
    .skip(skip)
    .limit(limit)
    .lean();

  return res.json({
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1 && totalPages > 0
    },
    filtres: {
      type: req.query.type || null,
      territoire: req.query.territoire || null,
      natureZonage: req.query.natureZonage || null
    },
    data: entites
  });
}

async function getEntiteByCode(req, res) {
  const filtre = { code: req.params.code };

  if (!validerType(req.query.type, res)) return;

  if (req.query.type) {
    filtre.type = req.query.type;
  }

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
      message:
        "Plusieurs entités possèdent ce code. Précisez le territoire avec ?territoire=CODE et éventuellement le type avec ?type=TYPE.",
      code: req.params.code
    });
  }

  return res.json(correspondances[0]);
}

module.exports = {
  getEntites,
  getEntiteByCode
};
