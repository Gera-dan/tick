require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');
const connectDB = require('./config/db');
const webRoutes = require('./routes/web');
const xiaoRoutes = require('./routes/xiao');
const { pagosRouter, stripeWebhook } = require('./routes/pagos');

const app = express();

// Necesario en Render: el rate limit usa la IP real de cada usuario
app.set('trust proxy', 1);

// Conexión a la base de datos
connectDB();

// IMPORTANTE: el webhook de Stripe necesita el cuerpo SIN procesar para validar la firma,
// por eso va ANTES de express.json().
app.post('/api/pagos/webhook', express.raw({ type: 'application/json' }), stripeWebhook);

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname))); // sirve index.html, custom.css, main.js

// Ruta de salud / bienvenida
app.get('/', (req, res) => {
  res.status(200).json({ message: '🎟️ API de Ticketmaster funcionando correctamente' });
});

// Rutas de la aplicación
app.use('/', pagosRouter);
app.use('/', webRoutes);
app.use('/api', xiaoRoutes); // verificación de eventos con la XIAO

// Manejo de rutas no encontradas
app.use((req, res) => {
  res.status(404).json({ message: 'Ruta no encontrada' });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`🚀 Servidor corriendo en el puerto ${PORT}`);
});