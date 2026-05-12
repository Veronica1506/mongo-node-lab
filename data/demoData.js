const clientes = [
  { nombre: "Ana Torres", correo: "ana.torres@demo.com", ciudad: "Lima", edad: 29 },
  { nombre: "Luis Rojas", correo: "luis.rojas@demo.com", ciudad: "Arequipa", edad: 35 },
  { nombre: "Carla Mendoza", correo: "carla.mendoza@demo.com", ciudad: "Cusco", edad: 31 },
  { nombre: "Diego Paredes", correo: "diego.paredes@demo.com", ciudad: "Arequipa", edad: 42 },
  { nombre: "Mariana Flores", correo: "mariana.flores@demo.com", ciudad: "Trujillo", edad: 27 }
];

const productos = [
  { nombre: "Laptop Pro 14", precio: 4200, stock: 8 },
  { nombre: "Mouse Inalambrico", precio: 95, stock: 12 },
  { nombre: "Teclado Mecanico", precio: 280, stock: 4 },
  { nombre: "Monitor 27 pulgadas", precio: 980, stock: 3 },
  { nombre: "Auriculares Bluetooth", precio: 190, stock: 7 }
];

const pedidos = [
  {
    clienteCorreo: "ana.torres@demo.com",
    items: [
      { productoNombre: "Laptop Pro 14", cantidad: 1 },
      { productoNombre: "Mouse Inalambrico", cantidad: 1 }
    ]
  },
  {
    clienteCorreo: "ana.torres@demo.com",
    items: [
      { productoNombre: "Auriculares Bluetooth", cantidad: 2 },
      { productoNombre: "Teclado Mecanico", cantidad: 1 }
    ]
  },
  {
    clienteCorreo: "diego.paredes@demo.com",
    items: [
      { productoNombre: "Monitor 27 pulgadas", cantidad: 1 },
      { productoNombre: "Mouse Inalambrico", cantidad: 2 }
    ]
  }
];

module.exports = {
  clientes,
  productos,
  pedidos
};
