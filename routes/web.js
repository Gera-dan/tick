const express = require('express');
const crypto = require('crypto');
const rateLimit = require('express-rate-limit');
const router = express.Router();
const Event = require('../models/Event');
const User = require('../models/User');

const SESSION_SECRET = process.env.SESSION_SECRET || 'development-only-change-this-secret';
const SESSION_MAX_AGE = 8 * 60 * 60 * 1000;

const registrationRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Demasiados intentos de registro. Inténtalo nuevamente en unos minutos.' },
});

function createSession(userId) {
  const expires = Date.now() + SESSION_MAX_AGE;
  const payload = `${userId}.${expires}`;
  const signature = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

function readSession(req) {
  const raw = req.headers.cookie?.split(';').map((item) => item.trim()).find((item) => item.startsWith('tick_session='))?.split('=')[1];
  if (!raw) return null;
  const [userId, expires, signature] = raw.split('.');
  const payload = `${userId}.${expires}`;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  if (!userId || !expires || !signature || Number(expires) < Date.now() || signature.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return null;
  return userId;
}

router.get('/api/events', async (req, res) => {
  try {
    const events = await Event.find().sort({ fechaHora: 1 });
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

router.post('/api/users/register', registrationRateLimit, async (req, res) => {
  try {
    const { nombre, correo, password, passwordConfirm, confirmPassword, confirmarPassword } = req.body || {};
    const normalizedNombre = typeof nombre === 'string' ? nombre.trim() : '';
    const normalizedCorreo = typeof correo === 'string' ? correo.trim().toLowerCase() : '';
    const normalizedPassword = typeof password === 'string' ? password : '';
    const receivedConfirmation = typeof passwordConfirm === 'string' ? passwordConfirm : typeof confirmPassword === 'string' ? confirmPassword : typeof confirmarPassword === 'string' ? confirmarPassword : null;

    if (!normalizedNombre || !normalizedCorreo || !normalizedPassword) return res.status(400).json({ message: 'Nombre, correo y contraseña son obligatorios.' });
    if (normalizedPassword.length < 8) return res.status(400).json({ message: 'La contraseña debe tener al menos 8 caracteres.' });
    if (receivedConfirmation !== null && normalizedPassword !== receivedConfirmation) return res.status(400).json({ message: 'La confirmación de contraseña no coincide.' });

    const existingUser = await User.findOne({ correo: normalizedCorreo }).select('_id');
    if (existingUser) return res.status(409).json({ message: 'El correo ya está registrado.' });

    const createdUser = await User.create({ nombre: normalizedNombre, correo: normalizedCorreo, password: normalizedPassword });
    return res.status(201).json({ message: 'Usuario registrado correctamente.', user: { _id: createdUser._id, nombre: createdUser.nombre, correo: createdUser.correo, createdAt: createdUser.createdAt } });
  } catch (error) {
    if (error?.code === 11000) return res.status(409).json({ message: 'El correo ya está registrado.' });
    if (error?.name === 'ValidationError') return res.status(400).json({ message: Object.values(error.errors || {}).map((item) => item.message).filter(Boolean)[0] || 'Datos de registro inválidos.' });
    return res.status(500).json({ message: 'No se pudo completar el registro. Inténtalo de nuevo más tarde.' });
  }
});

router.post('/api/auth/login', async (req, res) => {
  const correo = typeof req.body?.correo === 'string' ? req.body.correo.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!correo || !password) return res.status(400).json({ message: 'Correo y contraseña son obligatorios.' });
  try {
    const user = await User.findOne({ correo }).select('+password');
    if (!user || !(await User.verifyPassword(password, user.password))) return res.status(401).json({ message: 'Usuario o contraseña no válidos.' });
    res.cookie('tick_session', createSession(user._id.toString()), { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: SESSION_MAX_AGE, path: '/' });
    return res.status(200).json({ message: 'Autenticación correcta.', user: { id: user._id, nombre: user.nombre, correo: user.correo } });
  } catch (error) { return res.status(500).json({ message: 'No fue posible iniciar sesión.' }); }
});

router.get('/api/auth/me', async (req, res) => {
  try {
    const userId = readSession(req);
    if (!userId) return res.status(401).json({ message: 'Sesión no válida o expirada.' });
    const user = await User.findById(userId).select('nombre correo');
    if (!user) return res.status(401).json({ message: 'Sesión no válida o expirada.' });
    return res.json({ user });
  } catch (error) { return res.status(401).json({ message: 'Sesión no válida o expirada.' }); }
});

router.post('/api/auth/logout', (req, res) => {
  res.clearCookie('tick_session', { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/' });
  return res.json({ message: 'Sesión cerrada.' });
});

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
