const Territoire = require("../models/Territoire");
const EntiteAdministrative = require("../models/EntiteAdministrative");

async function getTerritoires(req, res) {
  const territoires = await Territoire.find()
    .sort({ nom: 1 })
    .lean();

  res.json({
    total: territoires.length,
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
    .sort({ nom: 1 })
    .lean();

  res.json({
    ...territoire,
    entitesAdministratives: entites
  });
}

module.exports = {
  getTerritoires,
  getTerritoireByCode
};
