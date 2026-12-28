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

const {
  lirePagination,
  reponsePagination,
  reponseErreurPagination
} = require("../utils/pagination");

const { reponseErreur } = require("../utils/apiResponse");

function validerType(type, res) {
  if (type && !TYPES_ENTITES.includes(type)) {
    reponseErreur(
      res,
      400,
      "TYPE_ENTITE_INVALIDE",
      "Type d'entité administrative invalide.",
      {
        typesAcceptes: TYPES_ENTITES
      }
    );

    return false;
  }

  return true;
}

async function getEntites(req, res) {
  const pagination = lirePagination(req.query);

  if (!pagination) {
    return reponseErreurPagination(res);
  }

  const { page, limit, skip } = pagination;
  const filtre = {};

  if (!validerType(req.query.type, res)) {
    return;
  }

  if (req.query.type) {
    filtre.type = req.query.type;
  }

  if (req.query.territoire) {
    const territoire = await Territoire.findOne({
      code: req.query.territoire
    }).lean();

    if (!territoire) {
      return reponseErreur(
        res,
        404,
        "TERRITOIRE_INTROUVABLE",
        "Territoire introuvable."
      );
    }

    filtre.territoire = territoire._id;
  }

  if (req.query.natureZonage) {
    if (!NATURES_ZONAGE.includes(req.query.natureZonage)) {
      return reponseErreur(
        res,
        400,
        "NATURE_ZONAGE_INVALIDE",
        "Nature de zonage invalide.",
        {
          naturesAcceptees: NATURES_ZONAGE
        }
      );
    }

    filtre.natureZonage = req.query.natureZonage;
  }

  const total = await EntiteAdministrative.countDocuments(filtre);

  const entites = await EntiteAdministrative.find(filtre)
    .populate("territoire", "code nom statut")
    .populate("parent", "code nom type natureZonage")
    .sort({ nom: 1, code: 1, type: 1 })
    .skip(skip)
    .limit(limit)
    .lean();

  return res.json({
    pagination: reponsePagination(page, limit, total),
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

  if (!validerType(req.query.type, res)) {
    return;
  }

  if (req.query.type) {
    filtre.type = req.query.type;
  }

  if (req.query.territoire) {
    const territoire = await Territoire.findOne({
      code: req.query.territoire
    }).lean();

    if (!territoire) {
      return reponseErreur(
        res,
        404,
        "TERRITOIRE_INTROUVABLE",
        "Territoire introuvable."
      );
    }

    filtre.territoire = territoire._id;
  }

  const correspondances = await EntiteAdministrative.find(filtre)
    .populate("territoire", "code nom statut")
    .populate("parent", "code nom type natureZonage")
    .limit(2)
    .lean();

  if (correspondances.length === 0) {
    return reponseErreur(
      res,
      404,
      "ENTITE_ADMINISTRATIVE_INTROUVABLE",
      "Entité administrative introuvable."
    );
  }

  if (correspondances.length > 1) {
    return reponseErreur(
      res,
      409,
      "CODE_ENTITE_AMBIGU",
      "Plusieurs entités possèdent ce code. Précisez le territoire avec ?territoire=CODE et éventuellement le type avec ?type=TYPE.",
      {
        code: req.params.code
      }
    );
  }

  return res.json(correspondances[0]);
}

module.exports = {
  getEntites,
  getEntiteByCode
};
