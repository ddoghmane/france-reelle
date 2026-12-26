const mongoose = require("mongoose");

const entiteAdministrativeSchema = new mongoose.Schema(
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

    type: {
      type: String,
      required: true,
      enum: [
        "region",
        "departement",
        "collectivite",
        "province",
        "circonscription",
        "autre"
      ]
    },

    territoire: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Territoire",
      required: true
    },

    parent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "EntiteAdministrative",
      default: null
    },

    // Nomenclature complémentaire pour les entités issues de COMER.
    natureZonage: {
      type: String,
      enum: ["CDM", "DIS", "CIR", "CPT", null],
      default: null
    },

    // Conservation du code de rattachement d'origine lorsqu'il existe.
    codeParentCog: {
      type: String,
      default: null,
      trim: true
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

entiteAdministrativeSchema.index(
  { territoire: 1, code: 1 },
  { unique: true }
);

entiteAdministrativeSchema.index({ parent: 1 });
entiteAdministrativeSchema.index({ type: 1 });

module.exports = mongoose.model(
  "EntiteAdministrative",
  entiteAdministrativeSchema
);
