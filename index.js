require("dotenv").config();
const connectDB = require("./database");
const { seedDemoData } = require("./services/storeService");

async function main() {
  try {
    await connectDB();
    const result = await seedDemoData({ reset: true });
    console.log(result.message);
    console.table(result.counts);
    process.exit(0);
  } catch (error) {
    console.error("No fue posible cargar los datos de prueba.", error.message);
    process.exit(1);
  }
}

main();
