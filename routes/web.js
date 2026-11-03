const express = require('express');
const crypto = require('crypto');
const rateLimit = require('express-rate-limit');
const router = express.Router();
const Event = require('../models/Event');
const User = require('../models/User');
const { enviarCodigoVerificacion } = require('../config/mailer');
const { crearToken, requireAuth } = require('../config/auth');

// Cuánto dura vivo el código antes de caducar
const CODIGO_VIGENCIA_MS = 15 * 60 * 1000; // 15 minutos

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

// Protege /verificar y /reenviar-codigo (evita adivinar el código a fuerza bruta
// y el spam de correos)
const verificationRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: 'Demasiados intentos de verificación. Inténtalo nuevamente en unos minutos.',
  },
});

router.get('/api/events', async (req, res) => {
  try {
    const fechaActual = new Date();
    
    // Solo busca eventos donde fechaHora sea mayor o igual a la fecha y hora actual
    const events = await Event.find({
      fechaHora: { $gte: fechaActual }
    }).sort({ fechaHora: 1 }); // 1 para ordenar del más cercano al más lejano en el tiempo
    
    return res.status(200).json(events);
  } catch (error) {
    return res.status(500).json({ message: 'Error al obtener los eventos', error: error.message });
  }
});

router.post('/api/events', async (req, res) => {
  try {
    const nuevoEvento = await Event.create(req.body);
    return res.status(201).json(nuevoEvento);
  } catch (error) {
    return res.status(400).json({ message: 'Error al crear el evento', error: error.message });
  }
});

// @route   POST /api/users/register
// @desc    Registrar un nuevo usuario y mandar el código de verificación por correo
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

    // El password se cifra solo (hook pre-save en el modelo)
    const nuevoUsuario = new User({
      nombre: normalizedNombre,
      correo: normalizedCorreo,
      password: normalizedPassword,
    });

    // 'codigo' es el número real (va por correo),
    // 'codigoCifrado' es lo único que se guarda en la base de datos.
    const { codigo, codigoCifrado } = await User.generarCodigoVerificacion();
    nuevoUsuario.codigoVerificacion = codigoCifrado;
    nuevoUsuario.codigoExpira = new Date(Date.now() + CODIGO_VIGENCIA_MS);

    await nuevoUsuario.save();

    // Si el correo falla, la cuenta ya existe: la persona puede pedir el reenvío.
    try {
      await enviarCodigoVerificacion(nuevoUsuario.correo, nuevoUsuario.nombre, codigo);
    } catch (mailError) {
      console.error('Error al enviar el código de verificación:', mailError);
      return res.status(201).json({
        message: 'Cuenta creada, pero no pudimos enviar el correo. Solicita un nuevo código.',
        correo: nuevoUsuario.correo,
        requiereVerificacion: true,
      });
    }

    return res.status(201).json({
      message: 'Cuenta creada. Revisa tu correo, te mandamos un código de verificación.',
      correo: nuevoUsuario.correo,
      requiereVerificacion: true,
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

    console.error('Error en /api/users/register:', error);
    return res.status(500).json({
      message: 'No se pudo completar el registro. Inténtalo de nuevo más tarde.',
    });
  }
});

// @route   POST /api/users/verificar
// @desc    Confirmar el código de verificación que la persona escribió
router.post('/api/users/verificar', verificationRateLimit, async (req, res) => {
  try {
    const { correo, codigo } = req.body || {};

    const normalizedCorreo = typeof correo === 'string' ? correo.trim().toLowerCase() : '';
    const normalizedCodigo = typeof codigo === 'string' || typeof codigo === 'number'
      ? String(codigo).trim()
      : '';

    if (!normalizedCorreo || !normalizedCodigo) {
      return res.status(400).json({ message: 'Correo y código son obligatorios.' });
    }

    const usuario = await User.findOne({ correo: normalizedCorreo })
      .select('+codigoVerificacion +codigoExpira');

    if (!usuario) {
      return res.status(404).json({ message: 'No encontramos una cuenta con ese correo.' });
    }

    if (usuario.verificado) {
      return res.status(200).json({ message: 'Esta cuenta ya estaba verificada.' });
    }

    const esValido = await usuario.verificarCodigo(normalizedCodigo);
    if (!esValido) {
      return res.status(400).json({ message: 'El código es incorrecto o ya expiró.' });
    }

    usuario.verificado = true;
    usuario.codigoVerificacion = undefined;
    usuario.codigoExpira = undefined;
    await usuario.save();

    return res.status(200).json({ message: '¡Cuenta verificada correctamente! Ya puedes iniciar sesión.' });
  } catch (error) {
    console.error('Error en /api/users/verificar:', error);
    return res.status(500).json({ message: 'Error al verificar el código.' });
  }
});

// @route   POST /api/users/reenviar-codigo
// @desc    Reenviar el código (por si caducó o no llegó el correo)
router.post('/api/users/reenviar-codigo', verificationRateLimit, async (req, res) => {
  try {
    const { correo } = req.body || {};

    const normalizedCorreo = typeof correo === 'string' ? correo.trim().toLowerCase() : '';
    if (!normalizedCorreo) {
      return res.status(400).json({ message: 'El correo es obligatorio.' });
    }

    const usuario = await User.findOne({ correo: normalizedCorreo });
    if (!usuario) {
      return res.status(404).json({ message: 'No encontramos una cuenta con ese correo.' });
    }
    if (usuario.verificado) {
      return res.status(200).json({ message: 'Esta cuenta ya estaba verificada.' });
    }

    const { codigo, codigoCifrado } = await User.generarCodigoVerificacion();
    usuario.codigoVerificacion = codigoCifrado;
    usuario.codigoExpira = new Date(Date.now() + CODIGO_VIGENCIA_MS);
    await usuario.save();

    await enviarCodigoVerificacion(usuario.correo, usuario.nombre, codigo);

    return res.status(200).json({ message: 'Te mandamos un nuevo código.' });
  } catch (error) {
    console.error('Error en /api/users/reenviar-codigo:', error);
    return res.status(500).json({ message: 'Error al reenviar el código.' });
  }
});

// @route   POST /api/users/login
// @desc    Autenticar usuario con correo y contraseña (solo si ya verificó su correo)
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

    // Se revisa DESPUÉS de validar la contraseña, para no revelar
    // qué correos existen a quien no conoce la contraseña.
    if (!user.verificado) {
      return res.status(403).json({
        message: 'Todavía no verificas tu correo. Revisa tu bandeja de entrada.',
        correo: user.correo,
        requiereVerificacion: true,
      });
    }

    // Token firmado: el servidor puede comprobar que es auténtico (ver config/auth.js)
    const token = crearToken(user._id);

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

// @route   GET /api/users/me
// @desc    Devuelve los datos del usuario con sesión iniciada (valida el token)
router.get('/api/users/me', requireAuth, (req, res) => {
  return res.status(200).json({
    _id: req.user._id,
    nombre: req.user.nombre,
    correo: req.user.correo,
  });
});

// ==========================================
// RUTAS DE GESTIÓN DE CUENTA (NUEVAS)
// ==========================================

// @route   PUT /api/users/me
// @desc    Actualizar el nombre del usuario
router.put('/api/users/me', requireAuth, async (req, res) => {
  try {
    const { nombre } = req.body;
    if (!nombre || nombre.trim().length < 3) {
      return res.status(400).json({ message: 'El nombre debe tener al menos 3 caracteres.' });
    }

    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'Usuario no encontrado.' });

    user.nombre = nombre.trim();
    await user.save();

    return res.status(200).json({ 
      message: 'Información actualizada correctamente.',
      user: { _id: user._id, nombre: user.nombre, correo: user.correo }
    });
  } catch (error) {
    console.error('Error en /api/users/me PUT:', error);
    return res.status(500).json({ message: 'Error al actualizar información.' });
  }
});

// @route   POST /api/users/solicitar-cambio-password
// @desc    Genera un nuevo código de verificación y lo envía al correo del usuario autenticado
router.post('/api/users/solicitar-cambio-password', requireAuth, verificationRateLimit, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'Usuario no encontrado.' });

    const { codigo, codigoCifrado } = await User.generarCodigoVerificacion();
    user.codigoVerificacion = codigoCifrado;
    user.codigoExpira = new Date(Date.now() + CODIGO_VIGENCIA_MS);
    await user.save();

    await enviarCodigoVerificacion(user.correo, user.nombre, codigo);

    return res.status(200).json({ message: 'Te hemos enviado un código de seguridad a tu correo.' });
  } catch (error) {
    console.error('Error en /api/users/solicitar-cambio-password:', error);
    return res.status(500).json({ message: 'Error al enviar el código de seguridad.' });
  }
});

// @route   POST /api/users/cambiar-password
// @desc    Valida el código enviado al correo y actualiza la contraseña
router.post('/api/users/cambiar-password', requireAuth, verificationRateLimit, async (req, res) => {
  try {
    const { codigo, nuevaPassword } = req.body;
    
    // Incluimos los campos ocultos para poder verificar el código
    const user = await User.findById(req.user._id).select('+codigoVerificacion +codigoExpira');
    if (!user) return res.status(404).json({ message: 'Usuario no encontrado.' });

    if (!nuevaPassword || nuevaPassword.length < 8) {
      return res.status(400).json({ message: 'La nueva contraseña debe tener al menos 8 caracteres.' });
    }

    const esValido = await user.verificarCodigo(codigo);
    if (!esValido) return res.status(400).json({ message: 'El código es incorrecto o ya expiró.' });

    // Cambiamos el password (el hook pre-save de Mongoose lo cifrará automáticamente)
    user.password = nuevaPassword;
    user.codigoVerificacion = undefined;
    user.codigoExpira = undefined;
    await user.save();

    return res.status(200).json({ message: '¡Contraseña actualizada con éxito!' });
  } catch (error) {
    console.error('Error en /api/users/cambiar-password:', error);
    return res.status(500).json({ message: 'Error al cambiar la contraseña.' });
  }
});
// @route   GET /api/users/mis-compras
// @desc    Obtener el historial de boletos pagados por el usuario
router.get('/api/users/mis-compras', requireAuth, async (req, res) => {
  try {
    // Datos simulados para visualizar la interfaz de historial:
    const comprasSimuladas = [
      {
        _id: "ORD-987654321",
        eventoNombre: "Concierto de Rock en Vivo",
        fechaEvento: "2026-11-15T20:00:00",
        cantidad: 2,
        totalCobrado: 1700,
        estado: "pagado",
        fechaCompra: new Date().toISOString()
      },
      {
        _id: "ORD-123456789",
        eventoNombre: "Expo Gastronómica Internacional",
        fechaEvento: "2026-10-18T11:00:00",
        cantidad: 1,
        totalCobrado: 300,
        estado: "pagado",
        fechaCompra: new Date(Date.now() - 86400000 * 3).toISOString()
      }
    ];
    
    return res.status(200).json(comprasSimuladas);
  } catch (error) {
    console.error('Error en mis-compras:', error);
    return res.status(500).json({ message: 'Error al obtener el historial de compras.' });
  }
});
// @route   GET /seed
// @desc    Insertar datos de prueba si la colección está vacía
//          (útil para inicializar la base de datos tras el despliegue en Railway)
router.get('/seed', async (req, res) => {
  try {
    const count = await Event.countDocuments();
    if (count > 0) return res.status(200).json({ message: 'La base de datos ya contiene eventos. No se insertaron datos de prueba.', totalEventos: count });
    const eventosDePrueba = [
      { nombre: 'Concierto de Rock en Vivo', categoria: 'Música', fechaHora: new Date('2026-11-15T20:00:00'), ubicacion: 'Foro Sol, Ciudad de México', descripcion: 'Una noche épica de rock con las mejores bandas nacionales e internacionales.', precioBoleto: 850, cantidadBoletos: 5000, imagen: 'https://placehold.co/600x400?text=Rock+Concert' },
      { nombre: 'Festival de Comedia Stand-Up', categoria: 'Comedia', fechaHora: new Date('2026-10-02T19:30:00'), ubicacion: 'Teatro Metropólitan, Ciudad de México', descripcion: 'Los mejores comediantes del momento en una sola noche llena de risas.', precioBoleto: 450, cantidadBoletos: 1200, imagen: 'https://placehold.co/600x400?text=Stand+Up' },
      { nombre: 'Final de Liga - Fútbol', categoria: 'Deportes', fechaHora: new Date('2026-12-05T17:00:00'), ubicacion: 'Estadio Azteca, Ciudad de México', descripcion: 'El partido decisivo del campeonato. ¡No te lo pierdas!', precioBoleto: 1200, cantidadBoletos: 8000, imagen: 'https://placehold.co/600x400?text=Futbol' },
      { nombre: 'Obra de Teatro: Hamlet', categoria: 'Teatro', fechaHora: new Date('2026-09-20T18:00:00'), ubicacion: 'Teatro de la Ciudad, Guadalajara', descripcion: 'Una reinterpretación moderna del clásico de Shakespeare.', precioBoleto: 380, cantidadBoletos: 600, imagen: 'https://placehold.co/600x400?text=Teatro' },
      { nombre: 'Expo Gastronómica Internacional', categoria: 'Gastronomía', fechaHora: new Date('2026-10-18T11:00:00'), ubicacion: 'Centro Citibanamex, Ciudad de México', descripcion: 'Degusta platillos de chefs reconocidos a nivel mundial.', precioBoleto: 300, cantidadBoletos: 3000, imagen: 'https://placehold.co/600x400?text=Gastronomia' },
    ];
    const eventosInsertados = await Event.insertMany(eventosDePrueba);
    return res.status(201).json({ message: '✅ Datos de prueba insertados correctamente.', totalEventos: eventosInsertados.length, eventos: eventosInsertados });
  } catch (error) { return res.status(500).json({ message: 'Error al insertar los datos de prueba', error: error.message }); }
});

module.exports = router;

// ==========================================
// GESTIÓN DE PERFIL Y RECUPERACIÓN DE CONTRASEÑA
// ==========================================

// 1. ACTUALIZAR INFORMACIÓN DEL PERFIL (Con sesión)
router.put('/api/users/me', requireAuth, async (req, res) => {
  try {
    const { nombre } = req.body;
    if (!nombre || nombre.trim().length < 3) {
      return res.status(400).json({ message: 'El nombre debe tener al menos 3 caracteres.' });
    }

    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'Usuario no encontrado.' });

    user.nombre = nombre.trim();
    await user.save();

    return res.status(200).json({ 
      message: 'Información actualizada correctamente.',
      user: { _id: user._id, nombre: user.nombre, correo: user.correo }
    });
  } catch (error) {
    console.error('Error en /api/users/me PUT:', error);
    return res.status(500).json({ message: 'Error al actualizar información.' });
  }
});

// 2. SOLICITAR CÓDIGO - OLVIDÉ MI CONTRASEÑA (Sin sesión)
router.post('/api/users/recuperar-password', verificationRateLimit, async (req, res) => {
  try {
    const { correo } = req.body;
    const normalizedCorreo = typeof correo === 'string' ? correo.trim().toLowerCase() : '';
    if (!normalizedCorreo) return res.status(400).json({ message: 'El correo es obligatorio.' });

    const user = await User.findOne({ correo: normalizedCorreo });
    if (!user) return res.status(404).json({ message: 'No encontramos una cuenta con ese correo.' });

    const { codigo, codigoCifrado } = await User.generarCodigoVerificacion();
    user.codigoVerificacion = codigoCifrado;
    user.codigoExpira = new Date(Date.now() + 15 * 60 * 1000); // 15 minutos
    await user.save();

    await enviarCodigoVerificacion(user.correo, user.nombre, codigo);
    return res.status(200).json({ message: 'Te hemos enviado un código de recuperación a tu correo.' });
  } catch (error) {
    console.error('Error en recuperar-password:', error);
    return res.status(500).json({ message: 'Error al solicitar el código.' });
  }
});

// 3. VALIDAR CÓDIGO Y RESTABLECER CONTRASEÑA (Sin sesión)
router.post('/api/users/restablecer-password', verificationRateLimit, async (req, res) => {
  try {
    const { correo, codigo, nuevaPassword } = req.body;
    const normalizedCorreo = typeof correo === 'string' ? correo.trim().toLowerCase() : '';
    
    if (!normalizedCorreo || !codigo || !nuevaPassword) return res.status(400).json({ message: 'Faltan datos obligatorios.' });
    if (nuevaPassword.length < 8) return res.status(400).json({ message: 'La nueva contraseña debe tener al menos 8 caracteres.' });

    const user = await User.findOne({ correo: normalizedCorreo }).select('+codigoVerificacion +codigoExpira');
    if (!user) return res.status(404).json({ message: 'Usuario no encontrado.' });

    const esValido = await user.verificarCodigo(codigo);
    if (!esValido) return res.status(400).json({ message: 'El código es incorrecto o ya expiró.' });

    user.password = nuevaPassword;
    user.codigoVerificacion = undefined;
    user.codigoExpira = undefined;
    await user.save();

    return res.status(200).json({ message: '¡Contraseña restablecida con éxito! Ya puedes iniciar sesión.' });
  } catch (error) {
    console.error('Error en restablecer-password:', error);
    return res.status(500).json({ message: 'Error al restablecer la contraseña.' });
  }
});

// 4. SOLICITAR CÓDIGO PARA CAMBIAR CONTRASEÑA (Con sesión iniciada en Dashboard)
router.post('/api/users/solicitar-cambio-password', requireAuth, verificationRateLimit, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'Usuario no encontrado.' });

    const { codigo, codigoCifrado } = await User.generarCodigoVerificacion();
    user.codigoVerificacion = codigoCifrado;
    user.codigoExpira = new Date(Date.now() + 15 * 60 * 1000); // 15 minutos
    await user.save();

    await enviarCodigoVerificacion(user.correo, user.nombre, codigo);
    return res.status(200).json({ message: 'Te hemos enviado un código de seguridad a tu correo.' });
  } catch (error) {
    console.error('Error en solicitar-cambio-password:', error);
    return res.status(500).json({ message: 'Error al enviar el código.' });
  }
});

// 5. VALIDAR CÓDIGO Y CAMBIAR CONTRASEÑA (Con sesión iniciada en Dashboard)
router.post('/api/users/cambiar-password', requireAuth, verificationRateLimit, async (req, res) => {
  try {
    const { codigo, nuevaPassword } = req.body;
    
    const user = await User.findById(req.user._id).select('+codigoVerificacion +codigoExpira');
    if (!user) return res.status(404).json({ message: 'Usuario no encontrado.' });

    if (!nuevaPassword || nuevaPassword.length < 8) return res.status(400).json({ message: 'La nueva contraseña debe tener al menos 8 caracteres.' });

    const esValido = await user.verificarCodigo(codigo);
    if (!esValido) return res.status(400).json({ message: 'El código es incorrecto o ya expiró.' });

    user.password = nuevaPassword;
    user.codigoVerificacion = undefined;
    user.codigoExpira = undefined;
    await user.save();

    return res.status(200).json({ message: '¡Contraseña actualizada con éxito!' });
  } catch (error) {
    console.error('Error en cambiar-password:', error);
    return res.status(500).json({ message: 'Error al cambiar la contraseña.' });
  }
});