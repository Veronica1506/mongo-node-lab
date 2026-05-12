require("dotenv").config();
const express = require("express");
const path = require("path");
const connectDB = require("./database");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

app.use("/api", require("./routes/api"));

app.use((req, res) => {
  res.status(404).json({ message: "Ruta no encontrada." });
});

app.use((error, req, res, next) => {
  let status = error.status || 500;
  let message = error.message || "Ocurrio un error interno.";

  if (error.code === 11000) {
    status = 409;
    message = "Ya existe un registro con ese valor unico.";
  }

  if (error.name === "ValidationError") {
    status = 400;
    message = Object.values(error.errors)
      .map((item) => item.message)
      .join(" ");
  }

  if (status >= 500) {
    console.error(error);
  }

  res.status(status).json({
    message,
    details: error.details || null
  });
});

async function startServer() {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`Servidor listo en http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("No se pudo iniciar la aplicacion.", error.message);
    process.exit(1);
  }
}

startServer();

module.exports = app;
