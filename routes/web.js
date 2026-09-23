const express = require('express');
const crypto = require('crypto');
const router = express.Router();
const Event = require('../models/Event');
const User = require('../models/User');

const SESSION_SECRET = process.env.SESSION_SECRET || 'development-only-change-this-secret';
const SESSION_MAX_AGE = 8 * 60 * 60 * 1000;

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
  try { return res.status(200).json(await Event.find().sort({ fechaHora: 1 })); }
  catch (error) { return res.status(500).json({ message: 'Error al obtener los eventos', error: error.message }); }
});

router.post('/api/events', async (req, res) => {
  try { return res.status(201).json(await Event.create(req.body)); }
  catch (error) { return res.status(400).json({ message: 'Error al crear el evento', error: error.message }); }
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

module.exports = router;
