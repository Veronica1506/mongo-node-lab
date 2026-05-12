const express = require("express");
const {
  createCliente,
  createProducto,
  createOrder,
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
} = require("../services/storeService");

const router = express.Router();

function asyncHandler(handler) {
  return async (req, res, next) => {
    try {
      await handler(req, res, next);
    } catch (error) {
      next(error);
    }
  };
}

router.get(
  "/dashboard",
  asyncHandler(async (req, res) => {
    const snapshot = await getDashboardSnapshot();
    res.json(snapshot);
  })
);

router.get(
  "/clientes",
  asyncHandler(async (req, res) => {
    res.json(await listClientes());
  })
);

router.post(
  "/clientes",
  asyncHandler(async (req, res) => {
    const cliente = await createCliente(req.body);
    res.status(201).json(cliente);
  })
);

router.get(
  "/productos",
  asyncHandler(async (req, res) => {
    res.json(await listProductos());
  })
);

router.post(
  "/productos",
  asyncHandler(async (req, res) => {
    const producto = await createProducto(req.body);
    res.status(201).json(producto);
  })
);

router.get(
  "/pedidos",
  asyncHandler(async (req, res) => {
    res.json(await listPedidos());
  })
);

router.post(
  "/pedido",
  asyncHandler(async (req, res) => {
    const pedido = await createOrder(req.body);
    res.status(201).json(pedido);
  })
);

router.post(
  "/seed",
  asyncHandler(async (req, res) => {
    const result = await seedDemoData({ reset: req.query.reset === "true" });
    res.json(result);
  })
);

router.get(
  "/clientes-frecuentes",
  asyncHandler(async (req, res) => {
    res.json(await getFrequentClients());
  })
);

router.get(
  "/stock-critico",
  asyncHandler(async (req, res) => {
    res.json(await getCriticalStock());
  })
);

router.get(
  "/pedidos-ciudad/:ciudad",
  asyncHandler(async (req, res) => {
    res.json(await getOrdersByCity(req.params.ciudad));
  })
);

router.get(
  "/ticket/:clienteId",
  asyncHandler(async (req, res) => {
    res.json(await getAverageTicket(req.params.clienteId));
  })
);

router.put(
  "/migrar-ciudad",
  asyncHandler(async (req, res) => {
    res.json(await migrateArequipaToLima());
  })
);

module.exports = router;
