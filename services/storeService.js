const mongoose = require("mongoose");
const Cliente = require("../models/Cliente");
const Producto = require("../models/Producto");
const Pedido = require("../models/Pedido");
const demoData = require("../data/demoData");

function createHttpError(status, message, details) {
  const error = new Error(message);
  error.status = status;
  error.details = details;
  return error;
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeCity(value) {
  return String(value || "").trim();
}

async function listClientes() {
  return Cliente.find().sort({ nombre: 1 }).lean();
}

async function listProductos() {
  return Producto.find().sort({ nombre: 1 }).lean();
}

async function listPedidos() {
  return Pedido.find()
    .populate("cliente", "nombre correo ciudad")
    .sort({ fecha: -1 })
    .lean();
}

async function createCliente(payload) {
  const nombre = String(payload.nombre || "").trim();
  const correo = String(payload.correo || "").trim().toLowerCase();
  const ciudad = normalizeCity(payload.ciudad);
  const edad = Number(payload.edad);

  if (!nombre || !correo || !ciudad || Number.isNaN(edad)) {
    throw createHttpError(400, "Datos de cliente incompletos o invalidos.");
  }

  const cliente = await Cliente.create({ nombre, correo, ciudad, edad });
  return cliente.toObject();
}

async function createProducto(payload) {
  const nombre = String(payload.nombre || "").trim();
  const precio = Number(payload.precio);
  const stock = Number(payload.stock);

  if (!nombre || Number.isNaN(precio) || Number.isNaN(stock)) {
    throw createHttpError(400, "Datos de producto incompletos o invalidos.");
  }

  if (precio < 0 || stock < 0) {
    throw createHttpError(400, "Precio y stock deben ser valores positivos.");
  }

  const producto = await Producto.create({ nombre, precio, stock });
  return producto.toObject();
}

async function getFrequentClients() {
  return Pedido.aggregate([
    { $group: { _id: "$cliente", totalPedidos: { $sum: 1 }, gastoAcumulado: { $sum: "$totalPedido" } } },
    { $match: { totalPedidos: { $gte: 2 } } },
    {
      $lookup: {
        from: "clientes",
        localField: "_id",
        foreignField: "_id",
        as: "cliente"
      }
    },
    { $unwind: "$cliente" },
    {
      $project: {
        _id: 0,
        clienteId: "$cliente._id",
        nombre: "$cliente.nombre",
        correo: "$cliente.correo",
        ciudad: "$cliente.ciudad",
        totalPedidos: 1,
        gastoAcumulado: 1
      }
    },
    { $sort: { totalPedidos: -1, nombre: 1 } }
  ]);
}

async function getCriticalStock() {
  return Producto.find({ stock: { $lt: 5 } }, "nombre stock").sort({ stock: 1, nombre: 1 }).lean();
}

async function getOrdersByCity(ciudad) {
  const normalizedCity = normalizeCity(ciudad);

  if (!normalizedCity) {
    throw createHttpError(400, "Debes indicar una ciudad.");
  }

  const clientes = await Cliente.find({
    ciudad: { $regex: new RegExp(`^${escapeRegex(normalizedCity)}$`, "i") }
  }).select("_id");

  if (!clientes.length) {
    return [];
  }

  const ids = clientes.map((cliente) => cliente._id);

  return Pedido.find({ cliente: { $in: ids } })
    .populate("cliente", "nombre correo ciudad")
    .sort({ fecha: -1 })
    .lean();
}

async function getAverageTicket(clienteId) {
  if (!mongoose.Types.ObjectId.isValid(clienteId)) {
    throw createHttpError(400, "El identificador del cliente no es valido.");
  }

  const cliente = await Cliente.findById(clienteId).lean();

  if (!cliente) {
    throw createHttpError(404, "Cliente no encontrado.");
  }

  const stats = await Pedido.aggregate([
    { $match: { cliente: new mongoose.Types.ObjectId(clienteId) } },
    {
      $group: {
        _id: "$cliente",
        totalPedidos: { $sum: 1 },
        gastoTotal: { $sum: "$totalPedido" },
        ticketPromedio: { $avg: "$totalPedido" }
      }
    }
  ]);

  const result = stats[0] || {
    totalPedidos: 0,
    gastoTotal: 0,
    ticketPromedio: 0
  };

  return {
    cliente,
    totalPedidos: result.totalPedidos,
    gastoTotal: Number(result.gastoTotal || 0),
    ticketPromedio: Number(result.ticketPromedio || 0)
  };
}

async function createOrder(payload) {
  const { cliente: clienteId, productos } = payload;

  if (!mongoose.Types.ObjectId.isValid(clienteId)) {
    throw createHttpError(400, "Cliente invalido.");
  }

  if (!Array.isArray(productos) || !productos.length) {
    throw createHttpError(400, "Debes enviar al menos un producto en el pedido.");
  }

  const cliente = await Cliente.findById(clienteId).lean();

  if (!cliente) {
    throw createHttpError(404, "Cliente no encontrado.");
  }

  const normalizedItems = productos.map((item) => ({
    producto: String(item.producto || "").trim(),
    cantidad: Number(item.cantidad)
  }));

  const invalidItem = normalizedItems.find(
    (item) => !mongoose.Types.ObjectId.isValid(item.producto) || !Number.isInteger(item.cantidad) || item.cantidad <= 0
  );

  if (invalidItem) {
    throw createHttpError(400, "Cada item debe tener un producto valido y una cantidad entera mayor a cero.");
  }

  const productIds = [...new Set(normalizedItems.map((item) => item.producto))];
  const productDocs = await Producto.find({ _id: { $in: productIds } }).lean();
  const productsById = new Map(productDocs.map((product) => [String(product._id), product]));

  if (productDocs.length !== productIds.length) {
    throw createHttpError(404, "Uno o mas productos no existen.");
  }

  const decrementedProducts = [];

  try {
    for (const item of normalizedItems) {
      const product = productsById.get(item.producto);

      if (!product) {
        throw createHttpError(404, "Producto no encontrado.");
      }

      const updateResult = await Producto.updateOne(
        { _id: product._id, stock: { $gte: item.cantidad } },
        { $inc: { stock: -item.cantidad } }
      );

      if (!updateResult.modifiedCount) {
        throw createHttpError(400, `Stock insuficiente para ${product.nombre}.`);
      }

      decrementedProducts.push({ productoId: product._id, cantidad: item.cantidad });
    }

    const pedidoItems = normalizedItems.map((item) => {
      const product = productsById.get(item.producto);
      const precioUnitario = Number(product.precio);
      const subtotal = precioUnitario * item.cantidad;

      return {
        producto: product._id,
        nombreProducto: product.nombre,
        precioUnitario,
        cantidad: item.cantidad,
        subtotal
      };
    });

    const totalPedido = pedidoItems.reduce((sum, item) => sum + item.subtotal, 0);

    const pedido = await Pedido.create({
      cliente: cliente._id,
      productos: pedidoItems,
      totalPedido
    });

    return Pedido.findById(pedido._id).populate("cliente", "nombre correo ciudad").lean();
  } catch (error) {
    for (const item of decrementedProducts) {
      await Producto.updateOne({ _id: item.productoId }, { $inc: { stock: item.cantidad } });
    }

    throw error;
  }
}

async function migrateArequipaToLima() {
  const result = await Cliente.updateMany(
    { ciudad: { $regex: /^Arequipa$/i } },
    { $set: { ciudad: "Lima" } }
  );

  return {
    matchedCount: result.matchedCount,
    modifiedCount: result.modifiedCount
  };
}

async function seedDemoData(options = {}) {
  const reset = Boolean(options.reset);

  if (reset) {
    await Pedido.deleteMany({});
    await Cliente.deleteMany({});
    await Producto.deleteMany({});
  }

  const currentCounts = await Promise.all([
    Cliente.countDocuments(),
    Producto.countDocuments(),
    Pedido.countDocuments()
  ]);

  if (!reset && currentCounts.some((count) => count > 0)) {
    return {
      seeded: false,
      message: "Ya existen datos en la base. Usa reset=true para reinicializar.",
      counts: {
        clientes: currentCounts[0],
        productos: currentCounts[1],
        pedidos: currentCounts[2]
      }
    };
  }

  const clientes = await Cliente.insertMany(demoData.clientes, { ordered: true });
  const productos = await Producto.insertMany(demoData.productos, { ordered: true });

  const clientesByCorreo = new Map(clientes.map((cliente) => [cliente.correo, cliente._id]));
  const productosByNombre = new Map(productos.map((producto) => [producto.nombre, producto._id]));

  for (const pedido of demoData.pedidos) {
    await createOrder({
      cliente: clientesByCorreo.get(pedido.clienteCorreo),
      productos: pedido.items.map((item) => ({
        producto: productosByNombre.get(item.productoNombre),
        cantidad: item.cantidad
      }))
    });
  }

  return {
    seeded: true,
    message: "Datos de prueba insertados correctamente.",
    counts: {
      clientes: await Cliente.countDocuments(),
      productos: await Producto.countDocuments(),
      pedidos: await Pedido.countDocuments()
    }
  };
}

async function getDashboardSnapshot() {
  const [clientes, productos, pedidos, clientesFrecuentes, stockCritico] = await Promise.all([
    listClientes(),
    listProductos(),
    listPedidos(),
    getFrequentClients(),
    getCriticalStock()
  ]);

  return {
    clientes,
    productos,
    pedidos,
    resumen: {
      totalClientes: clientes.length,
      totalProductos: productos.length,
      totalPedidos: pedidos.length,
      stockCritico: stockCritico.length,
      clientesFrecuentes: clientesFrecuentes.length
    }
  };
}

module.exports = {
  createCliente,
  createProducto,
  createOrder,
  createHttpError,
  getAverageTicket,
  getCriticalStock,
  getDashboardSnapshot,
  getFrequentClients,
  getOrdersByCity,
  listClientes,
  listPedidos,
  listProductos,
  migrateArequipaToLima,
  seedDemoData
};
