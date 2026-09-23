const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');
const Event = require('../models/Event');
const User = require('../models/User');

const registrationRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: 'Demasiados intentos de registro. Inténtalo nuevamente en unos minutos.',
  },
});

const loginRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: 'Demasiados intentos de inicio de sesión. Inténtalo nuevamente en unos minutos.',
  },
});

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

// @route   POST /api/users/register
// @desc    Registrar un nuevo usuario
router.post('/api/users/register', registrationRateLimit, async (req, res) => {
  try {
    const {
      nombre,
      correo,
      password,
      passwordConfirm,
      confirmPassword,
      confirmarPassword,
    } = req.body || {};

    const normalizedNombre = typeof nombre === 'string' ? nombre.trim() : '';
    const normalizedCorreo = typeof correo === 'string' ? correo.trim().toLowerCase() : '';
    const normalizedPassword = typeof password === 'string' ? password : '';
    const receivedConfirmation =
      typeof passwordConfirm === 'string'
        ? passwordConfirm
        : typeof confirmPassword === 'string'
          ? confirmPassword
          : typeof confirmarPassword === 'string'
            ? confirmarPassword
            : null;

    if (!normalizedNombre || !normalizedCorreo || !normalizedPassword) {
      return res.status(400).json({
        message: 'Nombre, correo y contraseña son obligatorios.',
      });
    }

    if (normalizedPassword.length < 8) {
      return res.status(400).json({
        message: 'La contraseña debe tener al menos 8 caracteres.',
      });
    }

    if (receivedConfirmation !== null && normalizedPassword !== receivedConfirmation) {
      return res.status(400).json({
        message: 'La confirmación de contraseña no coincide.',
      });
    }

    const existingUser = await User.findOne({ correo: normalizedCorreo }).select('_id');
    if (existingUser) {
      return res.status(409).json({
        message: 'El correo ya está registrado.',
      });
    }

    const createdUser = await User.create({
      nombre: normalizedNombre,
      correo: normalizedCorreo,
      password: normalizedPassword,
    });

    return res.status(201).json({
      message: 'Usuario registrado correctamente.',
      user: {
        _id: createdUser._id,
        nombre: createdUser.nombre,
        correo: createdUser.correo,
        createdAt: createdUser.createdAt,
      },
    });
  } catch (error) {
    if (error && error.code === 11000) {
      return res.status(409).json({
        message: 'El correo ya está registrado.',
      });
    }

    if (error && error.name === 'ValidationError') {
      const validationMessages = Object.values(error.errors || {})
        .map((err) => err.message)
        .filter(Boolean);

      return res.status(400).json({
        message: validationMessages[0] || 'Datos de registro inválidos.',
      });
    }

    return res.status(500).json({
      message: 'No se pudo completar el registro. Inténtalo de nuevo más tarde.',
    });
  }
});

// @route   POST /api/users/login
// @desc    Autenticar usuario con correo y contraseña
router.post('/api/users/login', loginRateLimit, async (req, res) => {
  try {
    const { correo, password } = req.body || {};

    const normalizedCorreo = typeof correo === 'string' ? correo.trim().toLowerCase() : '';
    const normalizedPassword = typeof password === 'string' ? password : '';

    if (!normalizedCorreo || !normalizedPassword) {
      return res.status(400).json({
        message: 'El correo y la contraseña son obligatorios.',
      });
    }

    // Traer el campo password que tiene select:false
    const user = await User.findOne({ correo: normalizedCorreo }).select('+password');

    if (!user) {
      return res.status(401).json({ message: 'Correo o contraseña incorrectos.' });
    }

    const isValid = await User.verifyPassword(normalizedPassword, user.password);

    if (!isValid) {
      return res.status(401).json({ message: 'Correo o contraseña incorrectos.' });
    }

    // Token simple stateless para el sprint (no requiere dependencias extras)
    const crypto = require('crypto');
    const token = crypto.randomBytes(32).toString('hex');

    return res.status(200).json({
      message: 'Inicio de sesión exitoso.',
      token,
      user: {
        _id: user._id,
        nombre: user.nombre,
        correo: user.correo,
      },
    });
  } catch (error) {
    return res.status(500).json({
      message: 'No se pudo iniciar sesión. Inténtalo de nuevo más tarde.',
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
