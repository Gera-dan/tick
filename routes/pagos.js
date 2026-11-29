const express = require('express');
const mongoose = require('mongoose');
const crypto = require('crypto');
const rateLimit = require('express-rate-limit');
const Stripe = require('stripe');
const QRCode = require('qrcode');
const Event = require('../models/Event');
const User = require('../models/User');
const Order = require('../models/Order');
const { enviarBoletosPorCorreo } = require('../config/ticketMailer');
const { requireAuth } = require('../config/auth');

const pagosRouter = express.Router();

const MAX_BOLETOS_POR_COMPRA = 10;
const SERVICE_FEE_PERCENT = 0.10; // Debe coincidir con evento.js

// Se crea hasta que se usa, para que dotenv ya haya cargado las variables
let stripeClient = null;
function getStripe() {
  if (!stripeClient) {
    if (!process.env.STRIPE_SECRET_KEY) {
      throw new Error('Falta la variable STRIPE_SECRET_KEY');
    }
    stripeClient = new Stripe(process.env.STRIPE_SECRET_KEY);
  }
  return stripeClient;
}

function getBaseUrl() {
  return (
    process.env.BASE_URL ||
    process.env.RENDER_EXTERNAL_URL || // Render la define automáticamente
    `http://localhost:${process.env.PORT || 4000}`
  ).replace(/\/$/, '');
}

const pagoRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Demasiados intentos de pago. Inténtalo nuevamente en unos minutos.' },
});

function limpiarTexto(valor, max = 120) {
  return typeof valor === 'string' ? valor.trim().slice(0, max) : '';
}

function enmascararCorreo(correo) {
  const [usuario, dominio] = String(correo || '').split('@');
  if (!usuario || !dominio) return '';
  return `${usuario.slice(0, 2)}***@${dominio}`;
}

// ------------------------------------------------------------------
// POST /api/pagos/crear-sesion
// Crea la orden pendiente + la sesión de Stripe Checkout (en MXN).
// El precio SIEMPRE se toma de la base de datos, nunca del navegador.
// ------------------------------------------------------------------
pagosRouter.post('/api/pagos/crear-sesion', pagoRateLimit, requireAuth, async (req, res) => {
  try {
    const { eventoId, cantidad, titular, asistente, telefono } = req.body || {};

    const qty = Number(cantidad);
    if (!Number.isInteger(qty) || qty < 1 || qty > MAX_BOLETOS_POR_COMPRA) {
      return res.status(400).json({ message: `La cantidad debe ser de 1 a ${MAX_BOLETOS_POR_COMPRA} boletos.` });
    }

    if (!mongoose.isValidObjectId(eventoId)) {
      return res.status(400).json({ message: 'Evento inválido.' });
    }

    const nombreTitular = limpiarTexto(titular);
    if (nombreTitular.length < 3) {
      return res.status(400).json({ message: 'Escribe el nombre completo del comprador.' });
    }

    // El usuario sale del token verificado por requireAuth, nunca de lo que mande el navegador
    const usuario = req.user;
    const evento = await Event.findById(eventoId);

    if (!evento) return res.status(404).json({ message: 'El evento no existe.' });

    // Solo se venden eventos verificados (los viejos sin el campo cuentan como verificados)
    const estaVerificado = await Event.exists({
      _id: evento._id,
      estadoVerificacion: { $nin: ['pendiente', 'rechazado'] },
    });
    if (!estaVerificado) {
      return res.status(403).json({ message: 'Este evento aún no está verificado.' });
    }

    if (new Date(evento.fechaHora).getTime() < Date.now()) {
      return res.status(400).json({ message: 'Este evento ya ocurrió.' });
    }

    if (evento.cantidadBoletos < qty) {
      return res.status(409).json({
        message: evento.cantidadBoletos > 0
          ? `Solo quedan ${evento.cantidadBoletos} boletos disponibles.`
          : 'Los boletos de este evento están agotados.',
      });
    }

    // Todo se calcula en centavos para evitar errores de decimales
    const precioCentavos = Math.round(Number(evento.precioBoleto) * 100);
    if (!Number.isFinite(precioCentavos) || precioCentavos <= 0) {
      return res.status(400).json({ message: 'Este evento es gratuito o no tiene precio de pago.' });
    }
    const subtotalCentavos = precioCentavos * qty;
    const cargoCentavos = Math.round(subtotalCentavos * SERVICE_FEE_PERCENT);
    const totalCentavos = subtotalCentavos + cargoCentavos;

    const orden = new Order({
      evento: evento._id,
      usuario: usuario._id,
      nombreEvento: evento.nombre,
      fechaEvento: evento.fechaHora,
      ubicacionEvento: evento.ubicacion,
      cantidad: qty,
      precioUnitario: precioCentavos / 100,
      cargoServicio: cargoCentavos / 100,
      total: totalCentavos / 100,
      titular: nombreTitular,
      asistente: limpiarTexto(asistente),
      telefono: limpiarTexto(telefono, 15),
      stripeSessionId: 'pendiente-' + crypto.randomBytes(8).toString('hex'), // se reemplaza abajo
    });

    const base = getBaseUrl();
    const session = await getStripe().checkout.sessions.create({
      mode: 'payment',
      currency: 'mxn',
      customer_email: usuario.correo,
      client_reference_id: String(usuario._id),
      line_items: [
        {
          quantity: qty,
          price_data: {
            currency: 'mxn',
            unit_amount: precioCentavos,
            product_data: {
              name: evento.nombre,
              description: 'Boleto digital con código QR',
            },
          },
        },
        {
          quantity: 1,
          price_data: {
            currency: 'mxn',
            unit_amount: cargoCentavos,
            product_data: { name: 'Cargo por servicio (10%)' },
          },
        },
      ],
      metadata: { ordenId: String(orden._id) },
      success_url: `${base}/pago-exitoso.html?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${base}/evento.html?id=${evento._id}&pago=cancelado`,
    });

    orden.stripeSessionId = session.id;
    await orden.save();

    return res.status(201).json({ url: session.url });
  } catch (error) {
    console.error('Error en /api/pagos/crear-sesion:', error);
    return res.status(500).json({ message: 'No se pudo iniciar el pago. Inténtalo de nuevo.' });
  }
});

// ------------------------------------------------------------------
// GET /api/pagos/orden/:sessionId
// Lo usa pago-exitoso.html para saber si el webhook ya confirmó el pago.
// No devuelve los códigos de los boletos (solo llegan por correo).
// ------------------------------------------------------------------
pagosRouter.get('/api/pagos/orden/:sessionId', async (req, res) => {
  try {
    const sessionId = limpiarTexto(req.params.sessionId, 200);
    const orden = await Order.findOne({ stripeSessionId: sessionId }).populate('usuario', 'correo');

    if (!orden) return res.status(404).json({ message: 'Orden no encontrada.' });

    return res.status(200).json({
      estado: orden.estado,
      folio: orden.folio,
      nombreEvento: orden.nombreEvento,
      cantidad: orden.cantidad,
      total: orden.total,
      correo: enmascararCorreo(orden.usuario?.correo),
      correoEnviado: orden.correoEnviado,
    });
  } catch (error) {
    console.error('Error en /api/pagos/orden:', error);
    return res.status(500).json({ message: 'No se pudo consultar la orden.' });
  }
});

// ------------------------------------------------------------------
// GET /api/boletos/qr/:archivo   (ej. /api/boletos/qr/TK-0123456789ABCDEF.png)
// Sirve la imagen del QR que se muestra dentro del correo. Solo genera QR de
// códigos que existen en una orden pagada, así no funciona como generador abierto.
// ------------------------------------------------------------------
const CODIGO_BOLETO_REGEX = /^TK-[0-9A-F]{16}$/;

pagosRouter.get('/api/boletos/qr/:archivo', async (req, res) => {
  try {
    const codigo = limpiarTexto(req.params.archivo, 40).replace(/\.png$/i, '');

    if (!CODIGO_BOLETO_REGEX.test(codigo)) {
      return res.status(404).json({ message: 'Boleto no encontrado.' });
    }

    const existe = await Order.exists({ 'boletos.codigo': codigo, estado: 'pagada' });
    if (!existe) {
      return res.status(404).json({ message: 'Boleto no encontrado.' });
    }

    const png = await QRCode.toBuffer(codigo, { width: 320, margin: 2, errorCorrectionLevel: 'M' });
    res.set('Content-Type', 'image/png');
    res.set('Cache-Control', 'public, max-age=31536000, immutable');
    return res.status(200).send(png);
  } catch (error) {
    console.error('Error en /api/boletos/qr:', error);
    return res.status(500).json({ message: 'No se pudo generar el QR.' });
  }
});

// ------------------------------------------------------------------
// Cumplimiento de la orden (se ejecuta SOLO desde el webhook)
// ------------------------------------------------------------------
function generarCodigoBoleto() {
  return `TK-${crypto.randomBytes(8).toString('hex').toUpperCase()}`;
}

async function cumplirOrden(session) {
  // "Reclama" la orden: si Stripe reintenta el webhook, solo una vez pasa de 'pendiente'
  const orden = await Order.findOneAndUpdate(
    { stripeSessionId: session.id, estado: 'pendiente' },
    { $set: { estado: 'procesando', stripePaymentIntent: String(session.payment_intent || '') } },
    { new: true }
  );

  if (!orden) return; // ya procesada o no existe

  try {
    // 1) Descontar inventario sin pasarse (atómico)
    if (!orden.inventarioDescontado) {
      const evento = await Event.findOneAndUpdate(
        { _id: orden.evento, cantidadBoletos: { $gte: orden.cantidad } },
        { $inc: { cantidadBoletos: -orden.cantidad } },
        { new: true }
      );

      if (!evento) {
        // Se agotaron mientras pagaba: se devuelve el dinero automáticamente
        orden.estado = 'error_inventario';
        try {
          if (session.payment_intent) {
            await getStripe().refunds.create({ payment_intent: String(session.payment_intent) });
            orden.estado = 'reembolsada';
          }
        } catch (refundError) {
          console.error('No se pudo reembolsar la orden', orden._id, refundError);
        }
        await orden.save();
        return;
      }

      orden.inventarioDescontado = true;
      await orden.save();
    }

    // 2) Generar boletos únicos
    orden.folio = `#TK-${String(orden._id).slice(-6).toUpperCase()}`;
    orden.boletos = Array.from({ length: orden.cantidad }, () => ({ codigo: generarCodigoBoleto() }));
    orden.estado = 'pagada';
    await orden.save();
  } catch (error) {
    // Si algo falló antes de quedar pagada, se libera para que Stripe reintente
    if (orden.estado !== 'pagada') {
      await Order.updateOne({ _id: orden._id }, { $set: { estado: 'pendiente' } });
    }
    throw error;
  }

  // 3) Enviar los boletos por correo. Si falla, el pago ya quedó registrado.
  try {
    const usuario = await User.findById(orden.usuario);
    await enviarBoletosPorCorreo({ correo: usuario.correo, nombre: usuario.nombre, orden });
    orden.correoEnviado = true;
    await orden.save();
  } catch (mailError) {
    console.error('Pago OK pero falló el envío de boletos. Orden:', orden._id, mailError);
  }
}

// ------------------------------------------------------------------
// Webhook de Stripe. Debe recibir el cuerpo CRUDO (ver index.js).
// ------------------------------------------------------------------
async function stripeWebhook(req, res) {
  let evento;
  try {
    evento = getStripe().webhooks.constructEvent(
      req.body,
      req.headers['stripe-signature'],
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (error) {
    console.error('Firma de webhook inválida:', error.message);
    return res.status(400).send('Firma inválida');
  }

  try {
    const session = evento.data.object;

    if (
      (evento.type === 'checkout.session.completed' ||
        evento.type === 'checkout.session.async_payment_succeeded') &&
      session.payment_status === 'paid'
    ) {
      await cumplirOrden(session);
    } else if (evento.type === 'checkout.session.expired') {
      await Order.updateOne(
        { stripeSessionId: session.id, estado: 'pendiente' },
        { $set: { estado: 'expirada' } }
      );
    }

    return res.status(200).json({ received: true });
  } catch (error) {
    console.error('Error procesando webhook:', error);
    return res.status(500).send('Error interno'); // Stripe reintentará
  }
}

module.exports = { pagosRouter, stripeWebhook };