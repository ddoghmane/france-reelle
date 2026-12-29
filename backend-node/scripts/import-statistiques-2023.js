require("dotenv").config();

const fs = require("fs");
const path = require("path");
const readline = require("readline");
const mongoose = require("mongoose");

const connectDB = require("../config/database");
const Commune = require("../models/Commune");
const IndicateurStatistique = require("../models/IndicateurStatistique");

const ANNEE = 2023;
const TAILLE_LOT = 500;
const MODE_APPLICATION = process.argv.includes("--apply");

const DOSSIER_POPULATION = path.join(
  __dirname,
  "../data/sources/population/processed"
);

const DOSSIER_EMPLOI = path.join(
  __dirname,
  "../data/sources/emploi/processed"
);

const FICHIERS = {
  populationCommunes: path.join(
    DOSSIER_POPULATION,
    "population_communes_2023.csv"
  ),
  populationArrondissements: path.join(
    DOSSIER_POPULATION,
    "population_arrondissements_2023.csv"
  ),
  emploi: path.join(
    DOSSIER_EMPLOI,
    "indicateurs_emploi_2023.csv"
  )
};

function cle(typeCog, code) {
  return `${typeCog}:${code}`;
}

function lireLigneCSV(ligne) {
  const champs = [];
  let champ = "";
  let entreGuillemets = false;

  for (let i = 0; i < ligne.length; i += 1) {
    const caractere = ligne[i];

    if (caractere === '"') {
      if (entreGuillemets && ligne[i + 1] === '"') {
        champ += '"';
        i += 1;
      } else {
        entreGuillemets = !entreGuillemets;
      }
    } else if (caractere === ";" && !entreGuillemets) {
      champs.push(champ);
      champ = "";
    } else {
      champ += caractere;
    }
  }

  if (entreGuillemets) {
    throw new Error("Champ CSV avec guillemet non fermé.");
  }

  champs.push(champ);
  return champs;
}

function nombreOuNull(valeur, contexte) {
  const nettoyee = String(valeur ?? "").trim();

  if (nettoyee === "") {
    return null;
  }

  const nombre = Number(nettoyee);

  if (!Number.isFinite(nombre)) {
    throw new Error(`Valeur numérique invalide (${contexte}) : ${valeur}`);
  }

  return nombre;
}

async function lireCSV(chemin, traiterLigne) {
  if (!fs.existsSync(chemin)) {
    throw new Error(`Fichier introuvable : ${chemin}`);
  }

  const flux = fs.createReadStream(chemin, {
    encoding: "utf8"
  });

  const lecteur = readline.createInterface({
    input: flux,
    crlfDelay: Infinity
  });

  let entetes = null;
  let numeroLigne = 0;

  for await (const ligneBrute of lecteur) {
    numeroLigne += 1;

    if (!ligneBrute.trim()) {
      continue;
    }

    const ligne = numeroLigne === 1
      ? ligneBrute.replace(/^\uFEFF/, "")
      : ligneBrute;

    const champs = lireLigneCSV(ligne);

    if (!entetes) {
      entetes = champs.map((champ) => champ.trim());
      continue;
    }

    if (champs.length !== entetes.length) {
      throw new Error(
        `Nombre de colonnes incorrect dans ${path.basename(chemin)}, ligne ${numeroLigne}.`
      );
    }

    const enregistrement = {};

    entetes.forEach((entete, index) => {
      enregistrement[entete] = champs[index].trim();
    });

    await traiterLigne(enregistrement, numeroLigne);
  }

  if (!entetes) {
    throw new Error(`Fichier CSV vide : ${chemin}`);
  }

  return {
    colonnes: entetes,
    lignes: numeroLigne - 1
  };
}

function verifierColonnes(colonnes, obligatoires, fichier) {
  const manquantes = obligatoires.filter(
    (colonne) => !colonnes.includes(colonne)
  );

  if (manquantes.length > 0) {
    throw new Error(
      `${fichier} : colonnes manquantes : ${manquantes.join(", ")}`
    );
  }
}

async function chargerPopulation(chemin, typeCog, populationMap) {
  const fichier = path.basename(chemin);
  let total = 0;

  const resultat = await lireCSV(chemin, (ligne, numero) => {
    const code = ligne["Code géographique"];

    if (!code) {
      throw new Error(`${fichier}, ligne ${numero} : code géographique absent.`);
    }

    const identifiant = cle(typeCog, code);

    if (populationMap.has(identifiant)) {
      throw new Error(`Doublon population détecté : ${identifiant}`);
    }

    populationMap.set(identifiant, {
      code,
      typeCog,
      population: {
        totale: nombreOuNull(ligne["Population (princ)"], `${identifiant} population`),
        moins15Ans: nombreOuNull(ligne["Pop 0-14 ans (princ)"], `${identifiant} moins15Ans`),
        de15a24Ans: nombreOuNull(ligne["Pop 15-24 ans (princ)"], `${identifiant} de15a24Ans`),
        de25a39Ans: nombreOuNull(ligne["Pop 25-39 ans (princ)"], `${identifiant} de25a39Ans`),
        de40a54Ans: nombreOuNull(ligne["Pop 40-54 ans (princ)"], `${identifiant} de40a54Ans`),
        de55a64Ans: nombreOuNull(ligne["Pop 55-64 ans (princ)"], `${identifiant} de55a64Ans`),
        de65a79Ans: nombreOuNull(ligne["Pop 65-79 ans (princ)"], `${identifiant} de65a79Ans`),
        plus80Ans: nombreOuNull(ligne["Pop 80 ans ou plus (princ)"], `${identifiant} plus80Ans`)
      }
    });

    total += 1;
  });

  verifierColonnes(
    resultat.colonnes,
    [
      "Code géographique",
      "Population (princ)",
      "Pop 0-14 ans (princ)",
      "Pop 15-24 ans (princ)",
      "Pop 25-39 ans (princ)",
      "Pop 40-54 ans (princ)",
      "Pop 55-64 ans (princ)",
      "Pop 65-79 ans (princ)",
      "Pop 80 ans ou plus (princ)"
    ],
    fichier
  );

  return total;
}

async function chargerEmploi(chemin, emploiMap) {
  const fichier = path.basename(chemin);
  let total = 0;

  const resultat = await lireCSV(chemin, (ligne, numero) => {
    const typeCog = ligne.type_geographique;
    const code = ligne.code_geographique;

    if (!["COM", "ARM"].includes(typeCog) || !code) {
      throw new Error(
        `${fichier}, ligne ${numero} : type ou code géographique invalide.`
      );
    }

    const identifiant = cle(typeCog, code);

    if (emploiMap.has(identifiant)) {
      throw new Error(`Doublon emploi détecté : ${identifiant}`);
    }

    emploiMap.set(identifiant, {
      populationActive15a64: nombreOuNull(
        ligne.population_active_15_64,
        `${identifiant} population active`
      ),
      chomeurs15a64: nombreOuNull(
        ligne.chomeurs_15_64,
        `${identifiant} chômeurs`
      ),
      actifsOccupes15a64: nombreOuNull(
        ligne.actifs_occupes_15_64,
        `${identifiant} actifs occupés`
      ),
      tauxChomage15a64Pct: nombreOuNull(
        ligne.taux_chomage_15_64_pct,
        `${identifiant} taux chômage`
      ),
      elevesEtudiantsStagiaires15Plus: nombreOuNull(
        ligne.eleves_etudiants_stagiaires_15_plus,
        `${identifiant} étudiants`
      )
    });

    total += 1;
  });

  verifierColonnes(
    resultat.colonnes,
    [
      "type_geographique",
      "code_geographique",
      "population_active_15_64",
      "chomeurs_15_64",
      "actifs_occupes_15_64",
      "taux_chomage_15_64_pct",
      "eleves_etudiants_stagiaires_15_plus"
    ],
    fichier
  );

  return total;
}

async function construireDonnees() {
  const populationMap = new Map();
  const emploiMap = new Map();

  console.log("\n===== LECTURE DES SOURCES =====");

  const communes = await chargerPopulation(
    FICHIERS.populationCommunes,
    "COM",
    populationMap
  );

  console.log(`Population communes : ${communes}`);

  const arrondissements = await chargerPopulation(
    FICHIERS.populationArrondissements,
    "ARM",
    populationMap
  );

  console.log(`Population arrondissements : ${arrondissements}`);

  const emploi = await chargerEmploi(FICHIERS.emploi, emploiMap);

  console.log(`Indicateurs emploi : ${emploi}`);

  const clesPopulation = new Set(populationMap.keys());
  const clesEmploi = new Set(emploiMap.keys());

  const sansEmploi = [...clesPopulation].filter(
    (identifiant) => !clesEmploi.has(identifiant)
  );

  const sansPopulation = [...clesEmploi].filter(
    (identifiant) => !clesPopulation.has(identifiant)
  );

  if (sansEmploi.length || sansPopulation.length) {
    throw new Error(
      [
        `Rapprochement CSV impossible.`,
        `Population sans emploi : ${sansEmploi.length}`,
        `Emploi sans population : ${sansPopulation.length}`,
        `Exemples : ${sansEmploi.slice(0, 5).join(", ")}`
      ].join("\n")
    );
  }

  const documents = [];

  for (const [identifiant, population] of populationMap) {
    documents.push({
      code: population.code,
      typeCog: population.typeCog,
      annee: ANNEE,
      population: population.population,
      emploi: emploiMap.get(identifiant)
    });
  }

  console.log("\n===== BILAN DU RAPPROCHEMENT =====");
  console.log(`Communes COM : ${communes}`);
  console.log(`Arrondissements ARM : ${arrondissements}`);
  console.log(`Total de documents statistiques : ${documents.length}`);
  console.log(`Correspondances sans emploi : ${sansEmploi.length}`);
  console.log(`Correspondances sans population : ${sansPopulation.length}`);

  if (documents.length !== 34903) {
    throw new Error(
      `Nombre de documents inattendu : ${documents.length}, attendu : 34903.`
    );
  }

  return documents;
}

async function appliquerImport(documents) {
  console.log("\n===== CONNEXION À MONGODB =====");
  await connectDB();

  console.log("\n===== VÉRIFICATION DES COMMUNES =====");

  const communes = await Commune.find({
    typeCog: { $in: ["COM", "ARM"] }
  })
    .select("_id code typeCog territoire")
    .lean();

  const communesMap = new Map(
    communes.map((commune) => [
      cle(commune.typeCog, commune.code),
      commune
    ])
  );

  const absentes = documents.filter(
    (document) => !communesMap.has(cle(document.typeCog, document.code))
  );

  if (absentes.length > 0) {
    throw new Error(
      `${absentes.length} communes statistiques absentes de MongoDB. Exemples : ${
        absentes.slice(0, 10).map((item) => cle(item.typeCog, item.code)).join(", ")
      }`
    );
  }

  console.log(`${documents.length} communes retrouvées dans MongoDB.`);

  await IndicateurStatistique.createIndexes();

  console.log("\n===== IMPORT PAR LOTS =====");

  let operations = [];
  let importees = 0;

  async function executerLot() {
    if (!operations.length) {
      return;
    }

    await IndicateurStatistique.bulkWrite(operations, {
      ordered: false
    });

    importees += operations.length;
    console.log(`${importees}/${documents.length} documents traités`);

    operations = [];
  }

  for (const document of documents) {
    const commune = communesMap.get(
      cle(document.typeCog, document.code)
    );

    const filtre = {
      territoire: commune.territoire,
      code: document.code,
      typeCog: document.typeCog,
      annee: ANNEE
    };

    const donnees = {
      commune: commune._id,
      territoire: commune.territoire,
      code: document.code,
      typeCog: document.typeCog,
      annee: ANNEE,
      population: document.population,
      emploi: document.emploi,
      sources: {
        population: "INSEE - Recensement de la population 2023",
        emploi: "INSEE - Indicateurs emploi 2023"
      }
    };

    operations.push({
      updateOne: {
        filter: filtre,
        update: { $set: donnees },
        upsert: true
      }
    });

    if (operations.length >= TAILLE_LOT) {
      await executerLot();
    }
  }

  await executerLot();

  const totalEnBase = await IndicateurStatistique.countDocuments({
    annee: ANNEE
  });

  console.log("\n===== IMPORT TERMINÉ =====");
  console.log(`Documents traités : ${importees}`);
  console.log(`Documents 2023 présents en base : ${totalEnBase}`);
}

async function main() {
  try {
    const documents = await construireDonnees();

    if (!MODE_APPLICATION) {
      console.log("\nSIMULATION TERMINÉE : aucune connexion MongoDB, aucune écriture.");
      console.log("Pour autoriser l'import réel : node scripts/import-statistiques-2023.js --apply");
      return;
    }

    await appliquerImport(documents);
  } catch (error) {
    console.error("\nÉCHEC DE L'IMPORT :", error.message);
    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
}

main();
