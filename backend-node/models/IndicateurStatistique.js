const mongoose = require("mongoose");

const indicateurStatistiqueSchema = new mongoose.Schema(
  {
    commune: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Commune",
      required: true
    },

    territoire: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Territoire",
      required: true
    },

    code: {
      type: String,
      required: true,
      trim: true
    },

    typeCog: {
      type: String,
      enum: ["COM", "ARM"],
      required: true
    },

    annee: {
      type: Number,
      required: true,
      min: 1900,
      max: 2100
    },

    population: {
      totale: {
        type: Number,
        min: 0,
        default: null
      },

      moins15Ans: {
        type: Number,
        min: 0,
        default: null
      },

      de15a24Ans: {
        type: Number,
        min: 0,
        default: null
      },

      de25a39Ans: {
        type: Number,
        min: 0,
        default: null
      },

      de40a54Ans: {
        type: Number,
        min: 0,
        default: null
      },

      de55a64Ans: {
        type: Number,
        min: 0,
        default: null
      },

      de65a79Ans: {
        type: Number,
        min: 0,
        default: null
      },

      plus80Ans: {
        type: Number,
        min: 0,
        default: null
      }
    },

    emploi: {
      populationActive15a64: {
        type: Number,
        min: 0,
        default: null
      },

      chomeurs15a64: {
        type: Number,
        min: 0,
        default: null
      },

      actifsOccupes15a64: {
        type: Number,
        min: 0,
        default: null
      },

      tauxChomage15a64Pct: {
        type: Number,
        min: 0,
        max: 100,
        default: null
      },

      elevesEtudiantsStagiaires15Plus: {
        type: Number,
        min: 0,
        default: null
      }
    },

    sources: {
      population: {
        type: String,
        default: "INSEE - Recensement de la population 2023"
      },

      emploi: {
        type: String,
        default: "INSEE - Indicateurs emploi 2023"
      }
    }
  },
  {
    timestamps: true
  }
);

// Un seul document par commune, type COG et année.
indicateurStatistiqueSchema.index(
  {
    territoire: 1,
    code: 1,
    typeCog: 1,
    annee: 1
  },
  {
    unique: true
  }
);

indicateurStatistiqueSchema.index({ commune: 1, annee: 1 });
indicateurStatistiqueSchema.index({ annee: 1, typeCog: 1 });

module.exports = mongoose.model(
  "IndicateurStatistique",
  indicateurStatistiqueSchema
);
