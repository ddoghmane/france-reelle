const Territoire = require("../models/Territoire");
const EntiteAdministrative = require("../models/EntiteAdministrative");

const {
  lirePagination,
  reponsePagination,
  reponseErreurPagination
} = require("../utils/pagination");

const { reponseErreur } = require("../utils/apiResponse");

async function getTerritoires(req, res) {
  const pagination = lirePagination(req.query);

  if (!pagination) {
    return reponseErreurPagination(res);
  }

  const { page, limit, skip } = pagination;

  const total = await Territoire.countDocuments();

  const territoires = await Territoire.find()
    .sort({ nom: 1, code: 1 })
    .skip(skip)
    .limit(limit)
    .lean();

  return res.json({
    pagination: reponsePagination(page, limit, total),
    data: territoires
  });
}

async function getTerritoireByCode(req, res) {
  const territoire = await Territoire.findOne({
    code: req.params.code
  }).lean();

  if (!territoire) {
    return reponseErreur(
      res,
      404,
      "TERRITOIRE_INTROUVABLE",
      "Territoire introuvable."
    );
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
