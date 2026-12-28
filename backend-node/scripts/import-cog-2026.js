
const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");

const SOURCE_DIR = path.join(__dirname, "../data/sources/cog_2026/raw");
const SOURCE = "COG 2026";

const FILES = {
  regions: "v_region_2026.csv",
  departements: "v_departement_2026.csv",
  communes: "v_commune_2026.csv",
  comer: "v_comer_2026.csv",
  communesComer: "v_commune_comer_2026.csv"
};

const DROM_BY_REGION = {
  "01": "971",
  "02": "972",
  "03": "973",
  "04": "974",
  "06": "976"
};

const TERRITOIRE_STATUTS = {
  "971": "DROM",
  "972": "DROM",
  "973": "DROM",
  "974": "DROM",
  "976": "DROM",
  "975": "COM",
  "977": "COM",
  "978": "COM",
  "986": "COM",
  "987": "COM",
  "988": "collectivite_sui_generis",
  "984": "TAAF",
  "981": "autre",
  "989": "autre"
};

const APPLY = process.argv.includes("--apply");

function parseCSV(content) {
  const text = content.replace(/^\uFEFF/, "");
  const rows = [];

  let row = [];
  let field = "";
  let quoted = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const next = text[i + 1];

    if (char === '"' && quoted && next === '"') {
      field += '"';
      i++;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === "," && !quoted) {
      row.push(field);
      field = "";
    } else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && next === "\n") i++;

      row.push(field);
      field = "";

      if (row.some(value => value.trim() !== "")) {
        rows.push(row);
      }

      row = [];
    } else {
      field += char;
    }
  }

  row.push(field);

  if (row.some(value => value.trim() !== "")) {
    rows.push(row);
  }

  if (rows.length === 0) {
    throw new Error("CSV vide.");
  }

  const headers = rows.shift().map(value => value.trim());

  return rows.map(values => {
    const result = {};

    headers.forEach((header, index) => {
      result[header] = (values[index] || "").trim();
    });

    return result;
  });
}

function readCSV(filename) {
  const filePath = path.join(SOURCE_DIR, filename);

  if (!fs.existsSync(filePath)) {
    throw new Error(`Fichier introuvable : ${filePath}`);
  }

  return parseCSV(fs.readFileSync(filePath, "utf8"));
}

function unique(values) {
  return [...new Set(values)];
}

function countBy(rows, field) {
  return rows.reduce((result, row) => {
    const value = row[field] || "(vide)";
    result[value] = (result[value] || 0) + 1;
    return result;
  }, {});
}

function findDuplicates(rows, getKey) {
  const counts = new Map();

  for (const row of rows) {
    const key = getKey(row);
    counts.set(key, (counts.get(key) || 0) + 1);
  }

  return [...counts.entries()]
    .filter(([, count]) => count > 1)
    .map(([key, count]) => ({ key, count }));
}

function assertNoDuplicates(label, duplicates, errors) {
  if (duplicates.length > 0) {
    console.error(`ERREUR ${label} :`, duplicates.slice(0, 10));
    errors.push(`${label} : doublons détectés.`);
    return false;
  }

  console.log(`OK ${label} : aucun doublon.`);
  return true;
}

// Résolution du parent communal.
// Une COMD peut avoir COMPARENT égal à son propre code.
// Dans ce cas, on recherche la COM correspondante.
function resolveParentRow(child, communeIndex) {
  const candidates = communeIndex.get(child.COMPARENT) || [];

  if (
    child.TYPECOM === "COMD" &&
    child.COMPARENT === child.COM
  ) {
    const comCandidates = candidates.filter(
      row => row.TYPECOM === "COM"
    );

    if (comCandidates.length === 1) {
      return {
        parent: comCandidates[0],
        status: "autoReferenceResoluCOM"
      };
    }

    return {
      parent: null,
      status: comCandidates.length === 0
        ? "parentIntrouvable"
        : "parentAmbiguNonResolu"
    };
  }

  if (!child.COMPARENT || child.COMPARENT === child.COM) {
    return {
      parent: null,
      status: child.COMPARENT ? "autoReference" : "sansParent"
    };
  }

  if (candidates.length === 0) {
    return {
      parent: null,
      status: "parentIntrouvable"
    };
  }

  if (candidates.length === 1) {
    return {
      parent: candidates[0],
      status: "parentUnique"
    };
  }

  // Règle vérifiée sur les 1 442 cas ambigus du COG 2026.
  if (child.TYPECOM === "COMD") {
    const com = candidates.filter(row => row.TYPECOM === "COM");
    const comd = candidates.filter(row => row.TYPECOM === "COMD");

    if (com.length === 1 && comd.length === 1) {
      return {
        parent: com[0],
        status: "parentAmbiguResoluCOM"
      };
    }
  }

  return {
    parent: null,
    status: "parentAmbiguNonResolu"
  };
}

function resolveDepartment(
  row,
  communeIndex,
  departmentCodes,
  visited = new Set()
) {
  if (row.DEP) {
    return {
      department: departmentCodes.has(row.DEP) ? row.DEP : null,
      status: departmentCodes.has(row.DEP)
        ? "direct"
        : "departementInconnu"
    };
  }

  if (!row.COMPARENT) {
    return {
      department: null,
      status: "sansParent"
    };
  }

  const currentKey = row.COM + "|" + row.TYPECOM;

  if (visited.has(currentKey)) {
    return {
      department: null,
      status: "cycle"
    };
  }

  const nextVisited = new Set(visited);
  nextVisited.add(currentKey);

  const resolution = resolveParentRow(row, communeIndex);

  if (!resolution.parent) {
    return {
      department: null,
      status: resolution.status
    };
  }

  const result = resolveDepartment(
    resolution.parent,
    communeIndex,
    departmentCodes,
    nextVisited
  );

  return {
    ...result,
    status: result.department ? "herite" : result.status
  };
}

function makeKey(...parts) {
  return parts.join("|");
}

function chunk(array, size = 1000) {
  const result = [];

  for (let i = 0; i < array.length; i += size) {
    result.push(array.slice(i, i + size));
  }

  return result;
}

async function bulkWriteInChunks(Model, operations) {
  for (const batch of chunk(operations)) {
    await Model.bulkWrite(batch, { ordered: true });
  }
}

function buildSourceData() {
  const regions = readCSV(FILES.regions);
  const departements = readCSV(FILES.departements);
  const communes = readCSV(FILES.communes);
  const comer = readCSV(FILES.comer);
  const communesComer = readCSV(FILES.communesComer);

  const errors = [];

  const regionIndex = new Map(regions.map(row => [row.REG, row]));
  const departmentIndex = new Map(
    departements.map(row => [row.DEP, row])
  );

  const departmentCodes = new Set(departmentIndex.keys());

  const communeIndex = new Map();

  for (const commune of communes) {
    if (!communeIndex.has(commune.COM)) {
      communeIndex.set(commune.COM, []);
    }

    communeIndex.get(commune.COM).push(commune);
  }

  console.log("\n=== CONTRÔLE DES DOUBLONS ===");

  assertNoDuplicates(
    "Régions",
    findDuplicates(regions, row => row.REG),
    errors
  );

  assertNoDuplicates(
    "Départements",
    findDuplicates(departements, row => row.DEP),
    errors
  );

  assertNoDuplicates(
    "Communes COG",
    findDuplicates(communes, row => `${row.COM}|${row.TYPECOM}`),
    errors
  );

  assertNoDuplicates(
    "COMER",
    findDuplicates(comer, row => row.COMER),
    errors
  );

  assertNoDuplicates(
    "Communes COMER",
    findDuplicates(
      communesComer,
      row => `${row.COMER}|${row.COM_COMER}|${row.NATURE_ZONAGE}`
    ),
    errors
  );

  assertNoDuplicates(
    "Codes des zonages spéciaux COMER",
    findDuplicates(
      communesComer.filter(row => row.NATURE_ZONAGE !== "COM"),
      row => `${row.COMER}|${row.COM_COMER}`
    ),
    errors
  );

  console.log("\n=== CONTRÔLE DES TYPES COMMUNAUX ===");

  const validTypes = ["COM", "COMD", "COMA", "ARM"];
  const invalidTypes = communes.filter(
    row => !validTypes.includes(row.TYPECOM)
  );

  console.table(countBy(communes, "TYPECOM"));

  if (invalidTypes.length > 0) {
    errors.push("Types communaux non reconnus.");
  }

  console.log("\n=== RÉSOLUTION DES DÉPARTEMENTS ===");

  const departmentStats = {};
  const resolvedDepartments = new Map();

  for (const commune of communes) {
    const result = resolveDepartment(
      commune,
      communeIndex,
      departmentCodes
    );

    departmentStats[result.status] =
      (departmentStats[result.status] || 0) + 1;

    if (!result.department) {
      errors.push(
        `Département non résolu pour ${commune.COM} (${commune.LIBELLE}) : ${result.status}.`
      );
    } else {
      resolvedDepartments.set(
        makeKey(commune.COM, commune.TYPECOM),
        result.department
      );
    }
  }

  console.table(departmentStats);

  console.log("\n=== RÉSOLUTION DES PARENTS ===");

  const parentStats = {
    sansParent: 0,
    autoReference: 0,
    autoReferenceResoluCOM: 0,
    parentUnique: 0,
    parentAmbiguResoluCOM: 0,
    parentIntrouvable: 0,
    parentAmbiguNonResolu: 0
  };

  const resolvedParents = new Map();

  for (const commune of communes) {
    const result = resolveParentRow(commune, communeIndex);

    parentStats[result.status] =
      (parentStats[result.status] || 0) + 1;

    if (
      result.status === "parentIntrouvable" ||
      result.status === "parentAmbiguNonResolu" ||
      result.status === "autoReference"
    ) {
      errors.push(
        `Parent non résolu pour ${commune.COM} (${commune.LIBELLE}) : ${result.status}.`
      );
    }

    if (result.parent) {
      resolvedParents.set(
        makeKey(commune.COM, commune.TYPECOM),
        result.parent
      );
    }
  }

  console.table(parentStats);

  if (parentStats.parentAmbiguResoluCOM !== 1442) {
    errors.push(
      `Nombre de parents ambigus résolus inattendu : ${parentStats.parentAmbiguResoluCOM}, attendu : 1442.`
    );
  }

  if (parentStats.autoReferenceResoluCOM !== 584) {
    errors.push(
      `Nombre d'auto-références COMD résolues inattendu : ${parentStats.autoReferenceResoluCOM}, attendu : 584.`
    );
  }

  if (parentStats.autoReference !== 0) {
    errors.push(
      `Auto-références non résolues : ${parentStats.autoReference}.`
    );
  }

  console.log("\n=== CONTRÔLE DES RÉGIONS ET DÉPARTEMENTS ===");

  for (const department of departements) {
    if (!regionIndex.has(department.REG)) {
      errors.push(
        `Région ${department.REG} absente pour le département ${department.DEP}.`
      );
    }
  }

  console.log("\n=== CONTRÔLE COMER ===");

  const comerCodes = new Set(comer.map(row => row.COMER));

  const invalidComer = communesComer.filter(
    row => !comerCodes.has(row.COMER)
  );

  console.log("Répartition COMER :", countBy(communesComer, "COMER"));
  console.log(
    "Répartition des natures :",
    countBy(communesComer, "NATURE_ZONAGE")
  );

  if (invalidComer.length > 0) {
    errors.push("Entrées COMER sans territoire correspondant.");
  }

  const ordinaryComer = communesComer.filter(
    row => row.NATURE_ZONAGE === "COM"
  );

  const specialComer = communesComer.filter(
    row => ["CDM", "DIS", "CIR", "CPT"].includes(row.NATURE_ZONAGE)
  );

  const unknownComer = communesComer.filter(
    row => !["COM", "CDM", "DIS", "CIR", "CPT"].includes(row.NATURE_ZONAGE)
  );

  if (unknownComer.length > 0) {
    errors.push("Nature de zonage COMER non reconnue.");
  }

  const ordinaryCodes = new Set(
    ordinaryComer.map(row => row.COM_COMER)
  );

  const overlaps = communes.filter(
    row => ordinaryCodes.has(row.COM)
  );

  if (overlaps.length > 0) {
    errors.push("Chevauchement des codes entre COG et COMER.");
  }

  const territories = [
    {
      code: "METROPOLE",
      nom: "France métropolitaine",
      statut: "metropole",
      source: SOURCE
    }
  ];

  for (const [regionCode, territoryCode] of Object.entries(DROM_BY_REGION)) {
    const region = regionIndex.get(regionCode);

    if (!region) {
      errors.push(`Région DROM absente : ${regionCode}.`);
      continue;
    }

    territories.push({
      code: territoryCode,
      nom: region.LIBELLE || region.NCCENR || regionCode,
      statut: "DROM",
      source: SOURCE
    });
  }

  for (const item of comer) {
    const statut = TERRITOIRE_STATUTS[item.COMER];

    if (!statut) {
      errors.push(`Statut manquant pour le territoire ${item.COMER}.`);
      continue;
    }

    territories.push({
      code: item.COMER,
      nom: item.LIBELLE || item.LIBENR || item.NCCENR || item.COMER,
      statut,
      source: SOURCE
    });
  }

  assertNoDuplicates(
    "Territoires préparés",
    findDuplicates(territories, row => row.code),
    errors
  );

  const regionEntities = regions.map(row => ({
    code: row.REG,
    nom: row.LIBELLE || row.NCCENR || row.REG,
    type: "region",
    territoireCode: DROM_BY_REGION[row.REG] || "METROPOLE",
    parentCode: null,
    parentType: null,
    natureZonage: null,
    codeParentCog: null,
    sourceCog: SOURCE
  }));

  const departmentEntities = departements.map(row => ({
    code: row.DEP,
    nom: row.LIBELLE || row.NCCENR || row.DEP,
    type: "departement",
    territoireCode: DROM_BY_REGION[row.REG] || "METROPOLE",
    parentCode: row.REG,
    parentType: "region",
    natureZonage: null,
    codeParentCog: row.REG,
    sourceCog: SOURCE
  }));

  const specialEntities = specialComer.map(row => ({
    code: row.COM_COMER,
    nom: row.LIBELLE || row.NCCENR || row.COM_COMER,
    type: "autre",
    territoireCode: row.COMER,
    parentCode: null,
    parentType: null,
    natureZonage: row.NATURE_ZONAGE,
    codeParentCog: null,
    sourceCog: SOURCE
  }));

  const entities = [
    ...regionEntities,
    ...departmentEntities,
    ...specialEntities
  ];

  // Le type différencie les régions des départements
  // qui peuvent partager un même code.
  assertNoDuplicates(
    "Entités administratives préparées",
    findDuplicates(
      entities,
      row => `${row.territoireCode}|${row.type}|${row.code}`
    ),
    errors
  );

  const communeCount = communes.length + ordinaryComer.length;

  console.log("\n=== PLAN D'IMPORT ===");
  console.log("Territoires :", territories.length);
  console.log("Entités administratives :", entities.length);
  console.log("Communes COG :", communes.length);
  console.log("Communes COMER :", ordinaryComer.length);
  console.log("Total communes :", communeCount);

  if (territories.length !== 15) {
    errors.push(`Nombre de territoires inattendu : ${territories.length}.`);
  }

  if (entities.length !== 129) {
    errors.push(`Nombre d'entités inattendu : ${entities.length}.`);
  }

  if (communeCount !== 37581) {
    errors.push(`Nombre de communes inattendu : ${communeCount}.`);
  }

  return {
    regions,
    departements,
    communes,
    ordinaryComer,
    territories,
    entities,
    resolvedDepartments,
    resolvedParents,
    errors
  };
}

async function importData(data) {
  require("dotenv").config({
    path: path.join(__dirname, "../.env")
  });

  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI absent du fichier backend-node/.env.");
  }

  const Territoire = require("../models/Territoire");
  const EntiteAdministrative = require("../models/EntiteAdministrative");
  const Commune = require("../models/Commune");

  await mongoose.connect(process.env.MONGODB_URI);

  console.log("\nConnexion MongoDB établie.");

  try {
    const existingTerritories = await Territoire.find()
      .select("_id code")
      .lean();

    const territoryIds = new Map(
      existingTerritories.map(row => [row.code, row._id])
    );

    for (const territory of data.territories) {
      if (!territoryIds.has(territory.code)) {
        territoryIds.set(
          territory.code,
          new mongoose.Types.ObjectId()
        );
      }
    }

    // Le type fait maintenant partie de la clé d'identification.
    const existingEntities = await EntiteAdministrative.find()
      .select("_id code type territoire")
      .lean();

    const entityIds = new Map();

    for (const entity of existingEntities) {
      entityIds.set(
        makeKey(
          String(entity.territoire),
          entity.code,
          entity.type
        ),
        entity._id
      );
    }

    for (const entity of data.entities) {
      const territoryId = territoryIds.get(entity.territoireCode);

      const key = makeKey(
        String(territoryId),
        entity.code,
        entity.type
      );

      if (!entityIds.has(key)) {
        entityIds.set(key, new mongoose.Types.ObjectId());
      }
    }

    const existingCommunes = await Commune.find()
      .select("_id code typeCog territoire")
      .lean();

    const communeIds = new Map();

    for (const commune of existingCommunes) {
      communeIds.set(
        makeKey(
          String(commune.territoire),
          commune.code,
          commune.typeCog
        ),
        commune._id
      );
    }

    for (const commune of data.communes) {
      const departmentCode = data.resolvedDepartments.get(
        makeKey(commune.COM, commune.TYPECOM)
      );

      const department = data.departements.find(
        row => row.DEP === departmentCode
      );

      if (!department) {
        throw new Error(
          `Département introuvable pour ${commune.COM}.`
        );
      }

      const territoryCode =
        DROM_BY_REGION[department.REG] || "METROPOLE";

      const territoryId = territoryIds.get(territoryCode);

      const key = makeKey(
        String(territoryId),
        commune.COM,
        commune.TYPECOM
      );

      if (!communeIds.has(key)) {
        communeIds.set(key, new mongoose.Types.ObjectId());
      }
    }

    for (const commune of data.ordinaryComer) {
      const territoryId = territoryIds.get(commune.COMER);

      const key = makeKey(
        String(territoryId),
        commune.COM_COMER,
        "COM"
      );

      if (!communeIds.has(key)) {
        communeIds.set(key, new mongoose.Types.ObjectId());
      }
    }

    const territoryOperations = data.territories.map(row => {
      const id = territoryIds.get(row.code);

      return {
        updateOne: {
          filter: { code: row.code },
          update: {
            $set: {
              nom: row.nom,
              statut: row.statut,
              source: row.source
            },
            $setOnInsert: { _id: id }
          },
          upsert: true
        }
      };
    });

    const entityOperations = data.entities.map(row => {
      const territoryId = territoryIds.get(row.territoireCode);

      const id = entityIds.get(
        makeKey(
          String(territoryId),
          row.code,
          row.type
        )
      );

      const parentId = row.parentCode
        ? entityIds.get(
            makeKey(
              String(territoryId),
              row.parentCode,
              row.parentType
            )
          )
        : null;

      if (row.parentCode && !parentId) {
        throw new Error(
          `Entité parente introuvable pour ${row.code} : ${row.parentCode}.`
        );
      }

      return {
        updateOne: {
          filter: {
            territoire: territoryId,
            code: row.code,
            type: row.type
          },
          update: {
            $set: {
              nom: row.nom,
              type: row.type,
              territoire: territoryId,
              parent: parentId,
              natureZonage: row.natureZonage,
              codeParentCog: row.codeParentCog,
              sourceCog: row.sourceCog
            },
            $setOnInsert: { _id: id }
          },
          upsert: true
        }
      };
    });

    const communeOperations = [];

    for (const commune of data.communes) {
      const departmentCode = data.resolvedDepartments.get(
        makeKey(commune.COM, commune.TYPECOM)
      );

      const department = data.departements.find(
        row => row.DEP === departmentCode
      );

      if (!department) {
        throw new Error(
          `Département introuvable pour ${commune.COM}.`
        );
      }

      const territoryCode =
        DROM_BY_REGION[department.REG] || "METROPOLE";

      const territoryId = territoryIds.get(territoryCode);

      const id = communeIds.get(
        makeKey(
          String(territoryId),
          commune.COM,
          commune.TYPECOM
        )
      );

      const parentRow = data.resolvedParents.get(
        makeKey(commune.COM, commune.TYPECOM)
      );

      const parentId = parentRow
        ? communeIds.get(
            makeKey(
              String(territoryId),
              parentRow.COM,
              parentRow.TYPECOM
            )
          )
        : null;

      if (parentRow && !parentId) {
        throw new Error(
          `Identifiant MongoDB du parent absent pour ${commune.COM}.`
        );
      }

      const departmentEntityId = entityIds.get(
        makeKey(
          String(territoryId),
          department.DEP,
          "departement"
        )
      );

      if (!departmentEntityId) {
        throw new Error(
          `Entité administrative absente pour le département ${department.DEP}.`
        );
      }

      communeOperations.push({
        updateOne: {
          filter: {
            territoire: territoryId,
            code: commune.COM,
            typeCog: commune.TYPECOM
          },
          update: {
            $set: {
              nom: commune.LIBELLE || commune.NCCENR || commune.COM,
              typeCog: commune.TYPECOM,
              codeParentCog: commune.COMPARENT || null,
              parent: parentId,
              territoire: territoryId,
              entiteAdministrative: departmentEntityId,
              comer: null,
              natureZonage: null,
              sourceCog: SOURCE
            },
            $setOnInsert: { _id: id }
          },
          upsert: true
        }
      });
    }

    for (const commune of data.ordinaryComer) {
      const territoryId = territoryIds.get(commune.COMER);

      const id = communeIds.get(
        makeKey(
          String(territoryId),
          commune.COM_COMER,
          "COM"
        )
      );

      communeOperations.push({
        updateOne: {
          filter: {
            territoire: territoryId,
            code: commune.COM_COMER,
            typeCog: "COM"
          },
          update: {
            $set: {
              nom: commune.LIBELLE || commune.NCCENR || commune.COM_COMER,
              typeCog: "COM",
              codeParentCog: null,
              parent: null,
              territoire: territoryId,
              entiteAdministrative: null,
              comer: commune.COMER,
              natureZonage: "COM",
              sourceCog: SOURCE
            },
            $setOnInsert: { _id: id }
          },
          upsert: true
        }
      });
    }

    console.log("\n=== ÉCRITURE MONGODB ===");

    await bulkWriteInChunks(Territoire, territoryOperations);
    console.log("Territoires traités :", territoryOperations.length);

    await bulkWriteInChunks(EntiteAdministrative, entityOperations);
    console.log("Entités traitées :", entityOperations.length);

    await bulkWriteInChunks(Commune, communeOperations);
    console.log("Communes traitées :", communeOperations.length);

    console.log("\nImport terminé.");
    console.log("Aucune collection n'a été vidée ou supprimée.");
  } finally {
    await mongoose.disconnect();
  }
}

async function main() {
  console.log("\n========================================");
  console.log(" IMPORT COG 2026");
  console.log("========================================");

  console.log(
    APPLY
      ? "MODE : IMPORT EXPLICITE"
      : "MODE : SIMULATION — AUCUNE ÉCRITURE"
  );

  const data = buildSourceData();

  if (data.errors.length > 0) {
    console.error("\nÉCHEC DU CONTRÔLE :", data.errors.length);

    for (const error of unique(data.errors)) {
      console.error(" -", error);
    }

    process.exitCode = 1;
    return;
  }

  console.log("\nTous les contrôles sont validés.");

  if (!APPLY) {
    console.log("\nSimulation terminée.");
    console.log("Aucune connexion MongoDB n'a été ouverte.");
    console.log("Aucune donnée n'a été modifiée.");
    console.log("\nPour autoriser explicitement l'import :");
    console.log("node backend-node/scripts/import-cog-2026.js --apply");
    return;
  }

  await importData(data);
}

main().catch(error => {
  console.error("\nERREUR DU SCRIPT :", error.message);
  process.exitCode = 1;

  if (mongoose.connection.readyState !== 0) {
    mongoose.disconnect().catch(() => {});
  }
});
