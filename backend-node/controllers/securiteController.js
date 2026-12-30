const fs = require("fs");
const path = require("path");

const fichierCSV = path.join(
  __dirname,
  "../data/delinquance-departements-2025.csv"
);

let donnees = null;

function chargerDonnees() {
  if (donnees) return donnees;

  const contenu = fs.readFileSync(fichierCSV, "utf8").replace(/^\uFEFF/, "");
  const lignes = contenu.trim().split(/\r?\n/);
  const entetes = lignes.shift().split(";").map(v => v.replace(/^"|"$/g, ""));

  donnees = lignes.map(ligne => {
    const valeurs = ligne.split(";").map(v => v.replace(/^"|"$/g, ""));
    return Object.fromEntries(entetes.map((cle, index) => [cle, valeurs[index]]));
  });

  return donnees;
}

function nombre(valeur) {
  const resultat = Number(String(valeur ?? "").replace(",", "."));
  return Number.isFinite(resultat) ? resultat : null;
}

exports.getSecuriteDepartement = (req, res) => {
  try {
    const code = String(req.params.code).padStart(2, "0");
    const annee = String(req.query.annee || "2025");

    if (!/^\d{2,3}$/.test(code) || !/^\d{4}$/.test(annee)) {
      return res.status(400).json({ message: "Code ou année invalide." });
    }

    const lignes = chargerDonnees().filter(
      ligne =>
        ligne.Code_departement === code &&
        ligne.annee === annee
    );

    if (!lignes.length) {
      return res.status(404).json({
        message: "Aucune donnée disponible pour ce département et cette année."
      });
    }

    const indicateurs = lignes.map(ligne => ({
      indicateur: ligne.indicateur,
      unite: ligne.unite_de_compte,
      nombre: nombre(ligne.nombre),
      tauxPourMille: nombre(ligne.taux_pour_mille),
      baseTaux: ligne.indicateur === "Cambriolages de logement"
        ? "logements"
        : "habitants"
    }));

    res.json({
      departement: code,
      region: lignes[0].Code_region,
      annee: Number(annee),
      source: "SSMSI - Ministère de l'Intérieur",
      indicateurs
    });
  } catch (error) {
    console.error("Erreur statistiques sécurité :", error);
    res.status(500).json({ message: "Erreur lors du chargement des données." });
  }
};
