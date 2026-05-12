const mongoose = require("mongoose");

const PedidoItemSchema = new mongoose.Schema(
  {
    producto: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Producto",
      required: true
    },
    nombreProducto: {
      type: String,
      required: true,
      trim: true
    },
    precioUnitario: {
      type: Number,
      required: true,
      min: 0
    },
    cantidad: {
      type: Number,
      required: true,
      min: 1
    },
    subtotal: {
      type: Number,
      required: true,
      min: 0
    }
  },
  {
    _id: false
  }
);

const PedidoSchema = new mongoose.Schema(
  {
    fecha: {
      type: Date,
      default: Date.now
    },
    cliente: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Cliente",
      required: true,
      index: true
    },
    productos: {
      type: [PedidoItemSchema],
      validate: [(items) => Array.isArray(items) && items.length > 0, "El pedido debe incluir productos."]
    },
    totalPedido: {
      type: Number,
      required: true,
      min: 0
    }
  },
  {
    timestamps: true,
    versionKey: false
  }
);

module.exports = mongoose.model("Pedido", PedidoSchema);
