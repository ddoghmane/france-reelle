const mongoose = require("mongoose");

const communeSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      trim: true
    },

    nom: {
      type: String,
      required: true,
      trim: true
    },

    // Nomenclature officielle TYPECOM du COG.
    typeCog: {
      type: String,
      enum: ["COM", "COMD", "COMA", "ARM"],
      default: "COM"
    },

    // Code COMPARENT d'origine, conservé même en cas d'auto-référence.
    codeParentCog: {
      type: String,
      default: null,
      trim: true
    },

    // Référence résolue vers la commune parente.
    parent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Commune",
      default: null
    },

    // Identifiant du territoire auquel appartient la commune.
    territoire: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Territoire",
      required: true
    },

    entiteAdministrative: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "EntiteAdministrative",
      default: null
    },

    // Champs spécifiques aux entrées de v_commune_comer_2026.csv.
    comer: {
      type: String,
      default: null,
      trim: true
    },

    natureZonage: {
      type: String,
      enum: ["COM", "DIS", "CIR", "CDM", "CPT", null],
      default: null
    },

    sourceCog: {
      type: String,
      default: "COG 2026"
    },

    population: {
      type: Number,
      min: 0,
      default: null
    },

    superficie: {
      type: Number,
      min: 0,
      default: null
    }
  },
  {
    timestamps: true
  }
);

communeSchema.index(
  { territoire: 1, code: 1, typeCog: 1 },
  { unique: true }
);

communeSchema.index({ parent: 1 });
communeSchema.index({ typeCog: 1 });
communeSchema.index({ comer: 1 });

module.exports = mongoose.model("Commune", communeSchema);
