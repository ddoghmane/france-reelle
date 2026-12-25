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
  { territoire: 1, code: 1 },
  { unique: true }
);

module.exports = mongoose.model(
  "Commune",
  communeSchema
);
