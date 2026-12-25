const mongoose = require("mongoose");

const territoireSchema = new mongoose.Schema(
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

    statut: {
      type: String,
      required: true,
      enum: [
        "metropole",
        "DROM",
        "COM",
        "collectivite_sui_generis",
        "TAAF",
        "autre"
      ]
    },

    description: {
      type: String,
      default: ""
    },

    source: {
      type: String,
      default: ""
    }
  },
  {
    timestamps: true
  }
);

territoireSchema.index(
  { code: 1 },
  { unique: true }
);

module.exports = mongoose.model(
  "Territoire",
  territoireSchema
);
