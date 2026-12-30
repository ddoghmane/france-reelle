const DemographieStatistique = require("../models/DemographieStatistique");

function lireAnnee(req, res) {
  const annee = Number(req.query.annee || 2023);

  if (!Number.isInteger(annee) || annee < 1900 || annee > 2100) {
    res.status(400).json({
      erreur: "ANNEE_INVALIDE",
      message: "L'année doit être comprise entre 1900 et 2100."
    });
    return null;
  }

  return annee;
}

function pourcentage(valeur, total) {
  if (!total || total <= 0) return null;
  return Number(((valeur / total) * 100).toFixed(2));
}

async function rechercherDemographie(req, res, type) {
  const annee = lireAnnee(req, res);
  if (annee === null) return;

  const code = String(req.params.code || "").trim().toUpperCase();

  if (!/^[0-9A-Z]{1,5}$/.test(code)) {
    return res.status(400).json({
      erreur: "CODE_INVALIDE",
      message: "Le code géographique est invalide."
    });
  }

  const document = await DemographieStatistique.findOne({
    code,
    typeGeographique: type,
    annee
  }).lean();

  if (!document) {
    return res.status(404).json({
      erreur: "DEMOGRAPHIE_INTROUVABLE",
      message: "Aucune donnée démographique trouvée pour ce territoire et cette année.",
      code,
      typeGeographique: type,
      annee
    });
  }

  return res.json({
    territoire: {
      code: document.code,
      typeGeographique: document.typeGeographique,
      annee: document.annee
    },

    populationTotale: document.immigration.total,

    immigration: {
      nonImmigres: document.immigration.nonImmigres,
      immigres: document.immigration.immigres,
      total: document.immigration.total,
      pourcentageImmigres: pourcentage(
        document.immigration.immigres,
        document.immigration.total
      )
    },

    nationalite: {
      francais: document.nationalite.francais,
      etrangers: document.nationalite.etrangers,
      total: document.nationalite.total,
      pourcentageEtrangers: pourcentage(
        document.nationalite.etrangers,
        document.nationalite.total
      )
    },

    sources: document.sources
  });
}

exports.getDemographieFrance = (req, res) =>
  rechercherDemographie(req, res, "FRANCE");

exports.getDemographieRegion = (req, res) =>
  rechercherDemographie(req, res, "REG");

exports.getDemographieDepartement = (req, res) =>
  rechercherDemographie(req, res, "DEP");

exports.getDemographieCommune = (req, res) =>
  rechercherDemographie(req, res, "COM");
