const express = require('express');
const router = express.Router();
const Event = require('../models/Event');

// @route   GET /api/events
// @desc    Obtener todos los eventos
router.get('/api/events', async (req, res) => {
  try {
    const events = await Event.find().sort({ fechaHora: 1 });
    res.status(200).json(events);
  } catch (error) {
    res.status(500).json({
      message: 'Error al obtener los eventos',
      error: error.message,
    });
  }
});

// @route   POST /api/events
// @desc    Crear un nuevo evento (lo usa el formulario "Publicar mi evento")
router.post('/api/events', async (req, res) => {
  try {
    const nuevoEvento = await Event.create(req.body);
    res.status(201).json(nuevoEvento);
  } catch (error) {
    res.status(400).json({
      message: 'Error al crear el evento',
      error: error.message,
    });
  }
});

// @route   GET /seed
// @desc    Insertar datos de prueba si la colección está vacía
//          (útil para inicializar la base de datos tras el despliegue en Railway)
router.get('/seed', async (req, res) => {
  try {
    const count = await Event.countDocuments();

    if (count > 0) {
      return res.status(200).json({
        message: 'La base de datos ya contiene eventos. No se insertaron datos de prueba.',
        totalEventos: count,
      });
    }

    const eventosDePrueba = [
      {
        nombre: 'Concierto de Rock en Vivo',
        categoria: 'Música',
        fechaHora: new Date('2026-11-15T20:00:00'),
        ubicacion: 'Foro Sol, Ciudad de México',
        descripcion: 'Una noche épica de rock con las mejores bandas nacionales e internacionales.',
        precioBoleto: 850,
        cantidadBoletos: 5000,
        imagen: 'https://placehold.co/600x400?text=Rock+Concert',
      },
      {
        nombre: 'Festival de Comedia Stand-Up',
        categoria: 'Comedia',
        fechaHora: new Date('2026-10-02T19:30:00'),
        ubicacion: 'Teatro Metropólitan, Ciudad de México',
        descripcion: 'Los mejores comediantes del momento en una sola noche llena de risas.',
        precioBoleto: 450,
        cantidadBoletos: 1200,
        imagen: 'https://placehold.co/600x400?text=Stand+Up',
      },
      {
        nombre: 'Final de Liga - Fútbol',
        categoria: 'Deportes',
        fechaHora: new Date('2026-12-05T17:00:00'),
        ubicacion: 'Estadio Azteca, Ciudad de México',
        descripcion: 'El partido decisivo del campeonato. ¡No te lo pierdas!',
        precioBoleto: 1200,
        cantidadBoletos: 8000,
        imagen: 'https://placehold.co/600x400?text=Futbol',
      },
      {
        nombre: 'Obra de Teatro: Hamlet',
        categoria: 'Teatro',
        fechaHora: new Date('2026-09-20T18:00:00'),
        ubicacion: 'Teatro de la Ciudad, Guadalajara',
        descripcion: 'Una reinterpretación moderna del clásico de Shakespeare.',
        precioBoleto: 380,
        cantidadBoletos: 600,
        imagen: 'https://placehold.co/600x400?text=Teatro',
      },
      {
        nombre: 'Expo Gastronómica Internacional',
        categoria: 'Gastronomía',
        fechaHora: new Date('2026-10-18T11:00:00'),
        ubicacion: 'Centro Citibanamex, Ciudad de México',
        descripcion: 'Degusta platillos de chefs reconocidos a nivel mundial.',
        precioBoleto: 300,
        cantidadBoletos: 3000,
        imagen: 'https://placehold.co/600x400?text=Gastronomia',
      },
    ];

    const eventosInsertados = await Event.insertMany(eventosDePrueba);

    res.status(201).json({
      message: '✅ Datos de prueba insertados correctamente.',
      totalEventos: eventosInsertados.length,
      eventos: eventosInsertados,
    });
  } catch (error) {
    res.status(500).json({
      message: 'Error al insertar los datos de prueba',
      error: error.message,
    });
  }
});

module.exports = router;
