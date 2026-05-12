const mongoose = require("mongoose");

const ClienteSchema = new mongoose.Schema(
  {
    nombre: {
      type: String,
      required: true,
      trim: true
    },
    correo: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },
    ciudad: {
      type: String,
      required: true,
      trim: true
    },
    edad: {
      type: Number,
      required: true,
      min: 18
    }
  },
  {
    timestamps: true,
    versionKey: false
  }
);

module.exports = mongoose.model("Cliente", ClienteSchema);
