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

module.exports = mongoose.model(
  "EntiteAdministrative",
  entiteAdministrativeSchema
);
