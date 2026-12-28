const Territoire = require("../models/Territoire");
const EntiteAdministrative = require("../models/EntiteAdministrative");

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

async function getTerritoires(req, res) {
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

  const total = await Territoire.countDocuments();
  const totalPages = Math.ceil(total / limit);
  const skip = (page - 1) * limit;

  const territoires = await Territoire.find()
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
    data: territoires
  });
}

async function getTerritoireByCode(req, res) {
  const territoire = await Territoire.findOne({
    code: req.params.code
  }).lean();

  if (!territoire) {
    return res.status(404).json({
      message: "Territoire introuvable."
    });
  }

  const entites = await EntiteAdministrative.find({
    territoire: territoire._id
  })
    .populate("parent", "code nom type natureZonage")
    .sort({ nom: 1, code: 1, type: 1 })
    .lean();

  return res.json({
    ...territoire,
    entitesAdministratives: entites
  });
}

module.exports = {
  getTerritoires,
  getTerritoireByCode
};
