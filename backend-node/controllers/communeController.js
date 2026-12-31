const Commune = require("../models/Commune");
const Territoire = require("../models/Territoire");

const TYPES_COG = ["COM", "COMD", "COMA", "ARM"];

const {
  lirePagination,
  reponsePagination,
  reponseErreurPagination
} = require("../utils/pagination");

const { reponseErreur } = require("../utils/apiResponse");

async function getCommunes(req, res) {
  const pagination = lirePagination(req.query);

  if (!pagination) {
    return reponseErreurPagination(res);
  }

  const { page, limit, skip } = pagination;
  const filtre = {};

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

  if (req.query.typeCog) {
    if (!TYPES_COG.includes(req.query.typeCog)) {
      return reponseErreur(
        res,
        400,
        "TYPE_COG_INVALIDE",
        "Type COG invalide.",
        {
          typesAcceptes: TYPES_COG
        }
      );
    }

    filtre.typeCog = req.query.typeCog;
  }

  if (req.query.comer) {
    filtre.comer = req.query.comer;
  }

  const recherche = String(req.query.recherche || "").trim();

  if (recherche.length > 100) {
    return reponseErreur(
      res,
      400,
      "RECHERCHE_TROP_LONGUE",
      "La recherche ne peut pas dépasser 100 caractères."
    );
  }

  if (recherche) {
    const terme = recherche.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    filtre.$or = [
      { nom: { $regex: terme, $options: "i" } },
      { code: { $regex: `^${terme}`, $options: "i" } }
    ];
  }

  const total = await Commune.countDocuments(filtre);

  const communes = await Commune.find(filtre)
    .populate("territoire", "code nom statut")
    .populate("entiteAdministrative", "code nom type")
    .populate("parent", "code nom typeCog")
    .sort({ nom: 1, code: 1 })
    .skip(skip)
    .limit(limit)
    .lean();

  return res.json({
    pagination: reponsePagination(page, limit, total),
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
      return reponseErreur(
        res,
        404,
        "TERRITOIRE_INTROUVABLE",
        "Territoire introuvable."
      );
    }

    filtre.territoire = territoire._id;
  }

  if (req.query.typeCog) {
    if (!TYPES_COG.includes(req.query.typeCog)) {
      return reponseErreur(
        res,
        400,
        "TYPE_COG_INVALIDE",
        "Type COG invalide.",
        {
          typesAcceptes: TYPES_COG
        }
      );
    }

    filtre.typeCog = req.query.typeCog;
  }

  const correspondances = await Commune.find(filtre)
    .populate("territoire", "code nom statut")
    .populate("parent", "code nom typeCog")
    .populate({
      path: "entiteAdministrative",
      select: "code nom type parent",
      populate: {
        path: "parent",
        select: "code nom type"
      }
    })
    .limit(2)
    .lean();

  if (correspondances.length === 0) {
    return reponseErreur(
      res,
      404,
      "COMMUNE_INTROUVABLE",
      "Commune introuvable."
    );
  }

  if (correspondances.length > 1) {
    return reponseErreur(
      res,
      409,
      "CODE_COMMUNE_AMBIGU",
      "Plusieurs communes possèdent ce code. Précisez le type COG avec ?typeCog=COM ou ?typeCog=COMD, et éventuellement le territoire.",
      {
        code: req.params.code
      }
    );
  }

  return res.json(correspondances[0]);
}

module.exports = {
  getCommunes,
  getCommuneByCode
};

