require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');              // 👈 nuevo
const connectDB = require('./config/db');
const webRoutes = require('./routes/web');

const app = express();

// Conexión a la base de datos
connectDB();

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname)));   // 👈 nuevo: sirve index.html, custom.css, main.js


// Ruta de salud / bienvenida
app.get('/', (req, res) => {
  res.status(200).json({ message: '🎟️ API de Ticketmaster funcionando correctamente' });
});

// Rutas de la aplicación
app.use('/', webRoutes);

// Manejo de rutas no encontradas
app.use((req, res) => {
  res.status(404).json({ message: 'Ruta no encontrada' });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`🚀 Servidor corriendo en el puerto ${PORT}`);
});
