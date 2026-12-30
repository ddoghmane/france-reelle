const fs = require("node:fs");
const path = require("node:path");
const { spawn } = require("node:child_process");
const readline = require("node:readline");
const mongoose = require("mongoose");

require("dotenv").config({ path: path.resolve(__dirname, "../.env") });

const DemographieStatistique = require("../models/DemographieStatistique");

const ROOT = path.resolve(__dirname, "..");
const DOSSIER = path.join(ROOT, "data/sources/demographie/raw");
const ANNEE = 2023;
const APPLIQUER = process.argv.includes("--apply");
const TYPES = new Set(["COM", "ARM", "DEP", "REG", "FRANCE"]);
const TOLERANCE = 0.02;

function parserCSV(ligne) {
  const resultat = [];
  let valeur = "";
  let guillemets = false;

  for (let i = 0; i < ligne.length; i++) {
    const c = ligne[i];

    if (c === '"') {
      if (guillemets && ligne[i + 1] === '"') {
        valeur += '"';
        i++;
      } else {
        guillemets = !guillemets;
      }
    } else if (c === ";" && !guillemets) {
      resultat.push(valeur);
      valeur = "";
    } else {
      valeur += c;
    }
  }

  resultat.push(valeur);
  return resultat;
}

async function lireArchive(archive, membre, traiter) {
  if (!fs.existsSync(archive)) {
    throw new Error(`Archive introuvable : ${archive}`);
  }

  const processus = spawn("unzip", ["-p", archive, membre]);
  let stderr = "";

  processus.stderr.setEncoding("utf8");
  processus.stderr.on("data", bloc => stderr += bloc);

  const fermeture = new Promise((resolve, reject) => {
    processus.once("error", reject);
    processus.once("close", code => {
      if (code === 0) resolve();
      else reject(new Error(`Erreur unzip (${code}) : ${stderr}`));
    });
  });

  const lecteur = readline.createInterface({
    input: processus.stdout,
    crlfDelay: Infinity
  });

  let numero = 0;

  for await (const ligne of lecteur) {
    numero++;
    if (numero === 1 || !ligne.trim()) continue;
    traiter(parserCSV(ligne), numero);
  }

  await fermeture;
}

function ajouter(carte, cle, categorie, valeur, source) {
  const nombre = Number(valeur);

  if (!Number.isFinite(nombre) || nombre < 0) {
    throw new Error(`Valeur invalide dans ${source} : ${cle} / ${categorie}`);
  }

  if (!carte.has(cle)) carte.set(cle, {});

  const valeurs = carte.get(cle);

  if (Object.hasOwn(valeurs, categorie)) {
    throw new Error(`Doublon dans ${source} : ${cle} / ${categorie}`);
  }

  valeurs[categorie] = nombre;
}

async function lireImmigration() {
  const carte = new Map();

  await lireArchive(
    path.join(DOSSIER, "immigration_2023.zip"),
    "DS_RP_TD_IMMI_AGESEXEMPSTA_PRINC_2023_data.csv",
    c => {
      const [code, type, emploi, age, immi, sexe, mesure, , , annee, valeur] = c;

      if (!TYPES.has(type)) return;
      if (emploi !== "_T" || age !== "_T" || sexe !== "_T") return;
      if (mesure !== "POP" || Number(annee) !== ANNEE) return;
      if (!["0", "1", "_T"].includes(immi)) return;

      ajouter(carte, `${type}:${code}`, immi, valeur, "immigration");
    }
  );

  return carte;
}

async function lireNationalite() {
  const carte = new Map();

  await lireArchive(
    path.join(DOSSIER, "nationalite_2023.zip"),
    "DS_RP_TD_NAT_AGESEX_PRINC_2023_data.csv",
    c => {
      const [code, type, nationalite, age, sexe, mesure, , , annee, valeur] = c;

      if (!TYPES.has(type)) return;
      if (age !== "_T" || sexe !== "_T") return;
      if (mesure !== "POP" || Number(annee) !== ANNEE) return;
      if (!["100", "250", "_T"].includes(nationalite)) return;

      ajouter(carte, `${type}:${code}`, nationalite, valeur, "nationalité");
    }
  );

  return carte;
}

function verifierCategories(carte, categories, source) {
  for (const [cle, valeurs] of carte) {
    for (const categorie of categories) {
      if (!Object.hasOwn(valeurs, categorie)) {
        throw new Error(`${source} : catégorie ${categorie} absente pour ${cle}`);
      }
    }
  }
}

function construireDocuments(immigration, nationalite) {
  verifierCategories(immigration, ["0", "1", "_T"], "Immigration");
  verifierCategories(nationalite, ["100", "250", "_T"], "Nationalité");

  if (immigration.size !== nationalite.size) {
    throw new Error(
      `Nombre de géographies différent : ${immigration.size} / ${nationalite.size}`
    );
  }

  const documents = [];

  for (const [cle, immi] of immigration) {
    const nat = nationalite.get(cle);

    if (!nat) {
      throw new Error(`Géographie absente du fichier nationalité : ${cle}`);
    }

    const [typeGeographique, code] = cle.split(":");

    const ecartImmigration = Math.abs(immi["0"] + immi["1"] - immi._T);
    const ecartNationalite = Math.abs(nat["100"] + nat["250"] - nat._T);
    const ecartTotaux = Math.abs(immi._T - nat._T);

    if (ecartImmigration > TOLERANCE) {
      throw new Error(`Total immigration incohérent pour ${cle}`);
    }

    if (ecartNationalite > TOLERANCE) {
      throw new Error(`Total nationalité incohérent pour ${cle}`);
    }

    if (ecartTotaux > TOLERANCE) {
      throw new Error(`Totaux immigration/nationalité différents pour ${cle}`);
    }

    documents.push({
      code,
      typeGeographique,
      annee: ANNEE,

      immigration: {
        nonImmigres: immi["0"],
        immigres: immi["1"],
        total: immi._T
      },

      nationalite: {
        francais: nat["250"],
        etrangers: nat["100"],
        total: nat._T
      },

      sources: {
        immigration: "INSEE - Recensement de la population 2023",
        nationalite: "INSEE - Recensement de la population 2023"
      }
    });
  }

  return documents;
}

function afficherBilan(documents) {
  console.log("\n===== BILAN DU CONTROLE =====");

  for (const type of ["COM", "ARM", "DEP", "REG", "FRANCE"]) {
    const nombre = documents.filter(d => d.typeGeographique === type).length;
    console.log(`${type.padEnd(8)} ${nombre}`);
  }

  console.log(`TOTAL    ${documents.length}`);

  for (const code of ["F", "FM"]) {
    const france = documents.find(
      d => d.typeGeographique === "FRANCE" && d.code === code
    );

    if (france) {
      const nom = code === "F" ? "France entière" : "France métropolitaine";
      console.log(
        `${nom} : ${Math.round(france.immigration.total).toLocaleString("fr-FR")} habitants`
      );
    }
  }

  const exemple = documents.find(
    d => d.typeGeographique === "COM" && d.code === "01001"
  );

  if (exemple) {
    console.log("\nExemple commune 01001 :");
    console.log(JSON.stringify(exemple, null, 2));
  }
}

async function enregistrer(documents) {
  const uri =
    process.env.MONGODB_URI ||
    process.env.MONGO_URI ||
    "mongodb://127.0.0.1:27017/france_reelle";

  await mongoose.connect(uri);

  try {
    const tailleLot = 500;

    for (let debut = 0; debut < documents.length; debut += tailleLot) {
      const lot = documents.slice(debut, debut + tailleLot);

      const operations = lot.map(document => ({
        updateOne: {
          filter: {
            typeGeographique: document.typeGeographique,
            code: document.code,
            annee: document.annee
          },
          update: { $set: document },
          upsert: true
        }
      }));

      await DemographieStatistique.bulkWrite(operations, { ordered: false });

      console.log(
        `Enregistré : ${Math.min(debut + lot.length, documents.length)} / ${documents.length}`
      );
    }
  } finally {
    await mongoose.disconnect();
  }
}

async function main() {
  console.log("Lecture des archives INSEE 2023...");

  const immigration = await lireImmigration();
  console.log(`Géographies immigration : ${immigration.size}`);

  const nationalite = await lireNationalite();
  console.log(`Géographies nationalité : ${nationalite.size}`);

  const documents = construireDocuments(immigration, nationalite);

  afficherBilan(documents);

  if (!APPLIQUER) {
    console.log("\nCONTROLE A BLANC : aucune écriture MongoDB.");
    console.log("Import réel : node scripts/import-demographie-2023.js --apply");
    return;
  }

  await enregistrer(documents);
  console.log("\nImport démographique terminé.");
}

main().catch(async erreur => {
  console.error("\nERREUR IMPORT DEMOGRAPHIE :", erreur.message);

  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect().catch(() => {});
  }

  process.exitCode = 1;
});
