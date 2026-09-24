const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI);
    console.log(`✅ MongoDB conectado: ${conn.connection.host}`);
  } catch (error) {
    console.error(`❌ Error al conectar con MongoDB: ${error.message}`);
    // Detenemos el proceso si no hay conexión a la base de datos,
    // ya que la app no puede funcionar sin ella.
    // process.exit(1);
  }
};

module.exports = connectDB;
