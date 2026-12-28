const Commune = require("../models/Commune");
const Territoire = require("../models/Territoire");

const TYPES_COG = ["COM", "COMD", "COMA", "ARM"];

const LIMITE_PAR_DEFAUT = 100;
const LIMITE_MAXIMALE = 500;

function lireParametreEntier(valeur, defaut) {
  if (valeur === undefined) {
    return defaut;
  }

  if (
    typeof valeur !== "string" ||
    !/^[1-9]\d*$/.test(valeur)
  ) {
    return null;
  }

  const nombre = Number(valeur);

  return Number.isSafeInteger(nombre) ? nombre : null;
}

async function getCommunes(req, res) {
  const filtre = {};

  const page = lireParametreEntier(req.query.page, 1);
  const limit = lireParametreEntier(
    req.query.limit,
    LIMITE_PAR_DEFAUT
  );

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

  if (req.query.typeCog) {
    if (!TYPES_COG.includes(req.query.typeCog)) {
      return res.status(400).json({
        message: "Type COG invalide.",
        typesAcceptes: TYPES_COG
      });
    }

    filtre.typeCog = req.query.typeCog;
  }

  if (req.query.comer) {
    filtre.comer = req.query.comer;
  }

  const total = await Commune.countDocuments(filtre);
  const totalPages = Math.ceil(total / limit);
  const skip = (page - 1) * limit;

  const communes = await Commune.find(filtre)
    .populate("territoire", "code nom statut")
    .populate("entiteAdministrative", "code nom type")
    .populate("parent", "code nom typeCog")
    .sort({ nom: 1, code: 1 })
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
      territoire: req.query.territoire || null,
      typeCog: req.query.typeCog || null,
      comer: req.query.comer || null
    },
    data: communes
  });
}

async function getCommuneByCode(req, res) {
  const filtre = {
    code: req.params.code
  };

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

  if (req.query.typeCog) {
    if (!TYPES_COG.includes(req.query.typeCog)) {
      return res.status(400).json({
        message: "Type COG invalide.",
        typesAcceptes: TYPES_COG
      });
    }

    filtre.typeCog = req.query.typeCog;
  }

  const correspondances = await Commune.find(filtre)
    .populate("territoire", "code nom statut")
    .populate("entiteAdministrative", "code nom type")
    .populate("parent", "code nom typeCog")
    .limit(2)
    .lean();

  if (correspondances.length === 0) {
    return res.status(404).json({
      message: "Commune introuvable."
    });
  }

  if (correspondances.length > 1) {
    return res.status(409).json({
      message:
        "Plusieurs communes possèdent ce code. Précisez le type COG avec ?typeCog=COM ou ?typeCog=COMD, et éventuellement le territoire.",
      code: req.params.code
    });
  }

  return res.json(correspondances[0]);
}

module.exports = {
  getCommunes,
  getCommuneByCode
};
