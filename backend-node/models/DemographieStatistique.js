const mongoose = require("mongoose");

const demographieStatistiqueSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      trim: true
    },

    typeGeographique: {
      type: String,
      required: true,
      enum: ["COM", "ARM", "DEP", "REG", "FRANCE"]
    },

    annee: {
      type: Number,
      required: true,
      min: 1900,
      max: 2100
    },

    immigration: {
      nonImmigres: {
        type: Number,
        min: 0,
        required: true
      },

      immigres: {
        type: Number,
        min: 0,
        required: true
      },

      total: {
        type: Number,
        min: 0,
        required: true
      }
    },

    nationalite: {
      francais: {
        type: Number,
        min: 0,
        required: true
      },

      etrangers: {
        type: Number,
        min: 0,
        required: true
      },

      total: {
        type: Number,
        min: 0,
        required: true
      }
    },

    sources: {
      immigration: {
        type: String,
        default: "INSEE - Recensement de la population 2023"
      },

      nationalite: {
        type: String,
        default: "INSEE - Recensement de la population 2023"
      }
    }
  },
  {
    timestamps: true
  }
);

demographieStatistiqueSchema.index(
  {
    typeGeographique: 1,
    code: 1,
    annee: 1
  },
  {
    unique: true
  }
);

demographieStatistiqueSchema.index({
  annee: 1,
  typeGeographique: 1
});

module.exports = mongoose.model(
  "DemographieStatistique",
  demographieStatistiqueSchema
);
