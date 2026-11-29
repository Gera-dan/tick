const express = require('express');
const crypto = require('crypto');
const mongoose = require('mongoose');
const Event = require('../models/Event');

const router = express.Router();

// Un evento pendiente solo espera a la XIAO este tiempo. Pasado ese plazo se ignora,
// así un evento viejo o de prueba nunca bloquea a los nuevos.
const VENTANA_VERIFICACION_MS = 15 * 60 * 1000; // 15 minutos

// Solo la XIAO (con la clave del .env) puede usar estas rutas
function checkDevice(req, res, next) {
  const key = Buffer.from(req.get('x-device-key') || '');
  const expected = Buffer.from(process.env.XIAO_KEY || '');
  if (!expected.length || key.length !== expected.length || !crypto.timingSafeEqual(key, expected)) {
    return res.status(401).json({ error: 'Dispositivo no autorizado' });
  }
  next();
}

// La XIAO pregunta: ¿hay algún evento esperando verificación?
router.get('/xiao/siguiente', checkDevice, async (req, res) => {
  try {
    // Toma el pendiente MÁS RECIENTE (el del organizador que está frente al kiosko)
    const ev = await Event.findOne({
      estadoVerificacion: 'pendiente',
      createdAt: { $gte: new Date(Date.now() - VENTANA_VERIFICACION_MS) },
    })
      .sort({ createdAt: -1 })
      .select('_id nombre');
    res.json(ev ? { hay: true, id: String(ev._id), nombre: ev.nombre } : { hay: false });
  } catch {
    res.status(500).json({ error: 'Error del servidor' });
  }
});

// La XIAO reporta el resultado
router.post('/xiao/resultado', checkDevice, async (req, res) => {
  try {
    const { id, detectado } = req.body || {};
    if (!mongoose.isValidObjectId(id)) return res.status(400).json({ error: 'id inválido' });
    if (detectado !== true) return res.json({ ok: true, verificado: false });

    const ev = await Event.findOneAndUpdate(
      { _id: id, estadoVerificacion: 'pendiente' },
      { estadoVerificacion: 'verificado', verificadoEn: new Date() },
      { new: true }
    );
    res.json({ ok: true, verificado: Boolean(ev) });
  } catch {
    res.status(500).json({ error: 'Error del servidor' });
  }
});

// La página consulta en qué estado va su evento
router.get('/events/:id/estado', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'id inválido' });
    const ev = await Event.findById(req.params.id).select('estadoVerificacion');
    if (!ev) return res.status(404).json({ error: 'No encontrado' });
    res.json({ estado: ev.estadoVerificacion });
  } catch {
    res.status(500).json({ error: 'Error del servidor' });
  }
});

module.exports = router;