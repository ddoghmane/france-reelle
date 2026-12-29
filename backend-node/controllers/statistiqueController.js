const IndicateurStatistique = require("../models/IndicateurStatistique");
const Commune = require("../models/Commune");
const EntiteAdministrative = require("../models/EntiteAdministrative");

const { reponseErreur } = require("../utils/apiResponse");

function lireAnnee(req, res) {
  const annee = Number(req.query.annee || 2023);

  if (!Number.isInteger(annee) || annee < 1900 || annee > 2100) {
    reponseErreur(
      res,
      400,
      "ANNEE_INVALIDE",
      "L'année doit être un nombre entier compris entre 1900 et 2100."
    );

    return null;
  }

  return annee;
}

function lireTerritoire(req, res) {
  const territoire = req.query.territoire;

  if (territoire && !/^[0-9A-Z]{1,5}$/.test(territoire)) {
    reponseErreur(
      res,
      400,
      "TERRITOIRE_INVALIDE",
      "Code territoire invalide."
    );

    return null;
  }

  return territoire || null;
}

async function agregerStatistiques(filtre) {
  const resultats = await IndicateurStatistique.aggregate([
    { $match: filtre },
    {
      $group: {
        _id: null,
        nombreEntrees: { $sum: 1 },

        populationTotale: {
          $sum: "$population.totale"
        },
        moins15Ans: { $sum: "$population.moins15Ans" },
        de15a24Ans: { $sum: "$population.de15a24Ans" },
        de25a39Ans: { $sum: "$population.de25a39Ans" },
        de40a54Ans: { $sum: "$population.de40a54Ans" },
        de55a64Ans: { $sum: "$population.de55a64Ans" },
        de65a79Ans: { $sum: "$population.de65a79Ans" },
        plus80Ans: { $sum: "$population.plus80Ans" },

        populationActive15a64: {
          $sum: "$emploi.populationActive15a64"
        },
        chomeurs15a64: {
          $sum: "$emploi.chomeurs15a64"
        },
        actifsOccupes15a64: {
          $sum: "$emploi.actifsOccupes15a64"
        },
        etudiants: {
          $sum: "$emploi.elevesEtudiantsStagiaires15Plus"
        }
      }
    },
    {
      $project: {
        _id: 0,
        nombreEntrees: 1,

        population: {
          totale: "$populationTotale",
          moins15Ans: "$moins15Ans",
          de15a24Ans: "$de15a24Ans",
          de25a39Ans: "$de25a39Ans",
          de40a54Ans: "$de40a54Ans",
          de55a64Ans: "$de55a64Ans",
          de65a79Ans: "$de65a79Ans",
          plus80Ans: "$plus80Ans"
        },

        emploi: {
          populationActive15a64: "$populationActive15a64",
          chomeurs15a64: "$chomeurs15a64",
          actifsOccupes15a64: "$actifsOccupes15a64",
          elevesEtudiantsStagiaires15Plus: "$etudiants",

          tauxChomage15a64Pct: {
            $cond: [
              { $gt: ["$populationActive15a64", 0] },
              {
                $multiply: [
                  {
                    $divide: [
                      "$chomeurs15a64",
                      "$populationActive15a64"
                    ]
                  },
                  100
                ]
              },
              null
            ]
          }
        }
      }
    }
  ]);

  return resultats[0] || null;
}

async function getStatistiquesGlobales(req, res) {
  const annee = lireAnnee(req, res);
  if (annee === null) return;

  const typeCog = req.query.typeCog || "COM";

  if (!["COM", "ARM"].includes(typeCog)) {
    return reponseErreur(
      res,
      400,
      "TYPE_COG_INVALIDE",
      "Type COG invalide.",
      { typesAcceptes: ["COM", "ARM"] }
    );
  }

  const statistiques = await agregerStatistiques({
    annee,
    typeCog
  });

  return res.json({
    annee,
    typeCog,
    statistiques: statistiques || {
      nombreEntrees: 0,
      population: {},
      emploi: {}
    }
  });
}

async function getStatistiquesCommune(req, res) {
  const annee = lireAnnee(req, res);
  if (annee === null) return;

  const filtre = {
    code: req.params.code,
    annee
  };

  if (req.query.typeCog) {
    if (!["COM", "ARM"].includes(req.query.typeCog)) {
      return reponseErreur(
        res,
        400,
        "TYPE_COG_INVALIDE",
        "Type COG invalide.",
        { typesAcceptes: ["COM", "ARM"] }
      );
    }

    filtre.typeCog = req.query.typeCog;
  }

  const correspondances = await IndicateurStatistique.find(filtre)
    .populate("commune", "code nom typeCog")
    .populate("territoire", "code nom statut")
    .limit(2)
    .lean();

  if (correspondances.length === 0) {
    return reponseErreur(
      res,
      404,
      "STATISTIQUES_INTROUVABLES",
      "Aucune statistique trouvée pour ce code et cette année."
    );
  }

  if (correspondances.length > 1) {
    return reponseErreur(
      res,
      409,
      "CODE_STATISTIQUE_AMBIGU",
      "Plusieurs résultats existent. Précisez ?typeCog=COM ou ?typeCog=ARM."
    );
  }

  return res.json(correspondances[0]);
}

async function getStatistiquesEntite(req, res, type) {
  const annee = lireAnnee(req, res);
  if (annee === null) return;

  const territoire = lireTerritoire(req, res);
  if (territoire === null && req.query.territoire) return;

  const filtreEntite = {
    code: req.params.code,
    type
  };

  if (territoire) {
    const Territoire = require("../models/Territoire");

    const territoireDoc = await Territoire.findOne({
      code: territoire
    }).select("_id").lean();

    if (!territoireDoc) {
      return reponseErreur(
        res,
        404,
        "TERRITOIRE_INTROUVABLE",
        "Territoire introuvable."
      );
    }

    filtreEntite.territoire = territoireDoc._id;
  }

  const entites = await EntiteAdministrative.find(filtreEntite)
    .populate("parent", "code nom type")
    .populate("territoire", "code nom statut")
    .limit(2)
    .lean();

  if (entites.length === 0) {
    return reponseErreur(
      res,
      404,
      "ENTITE_INTROUVABLE",
      "Entité administrative introuvable."
    );
  }

  if (entites.length > 1) {
    return reponseErreur(
      res,
      409,
      "CODE_ENTITE_AMBIGU",
      "Plusieurs entités possèdent ce code. Précisez ?territoire=CODE."
    );
  }

  const entite = entites[0];

  let departementIds = [entite._id];

  if (type === "region") {
    const departements = await EntiteAdministrative.find({
      type: "departement",
      parent: entite._id
    }).select("_id").lean();

    departementIds = departements.map((departement) => departement._id);
  }

  const communes = await Commune.find({
    typeCog: "COM",
    entiteAdministrative: { $in: departementIds }
  }).select("_id").lean();

  const communeIds = communes.map((commune) => commune._id);

  const statistiques = await agregerStatistiques({
    annee,
    typeCog: "COM",
    commune: { $in: communeIds }
  });

  if (!statistiques) {
    return reponseErreur(
      res,
      404,
      "STATISTIQUES_INTROUVABLES",
      "Aucune statistique disponible pour cette entité et cette année."
    );
  }

  return res.json({
    annee,
    entite,
    nombreCommunesReferencees: communes.length,
    statistiques
  });
}

async function getStatistiquesDepartement(req, res) {
  return getStatistiquesEntite(req, res, "departement");
}

async function getStatistiquesRegion(req, res) {
  return getStatistiquesEntite(req, res, "region");
}

module.exports = {
  getStatistiquesGlobales,
  getStatistiquesCommune,
  getStatistiquesDepartement,
  getStatistiquesRegion
};
