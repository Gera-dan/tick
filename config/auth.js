// Sesiones verificables: el login entrega un token firmado (HMAC) que el servidor puede
// comprobar en cada petición, en lugar de un valor aleatorio que nadie valida.
//
// Variable recomendada en Render: AUTH_SECRET (cualquier texto largo y secreto).
// Si no existe, se deriva de otra clave secreta que ya tengas (Stripe o MongoDB) para que
// las sesiones sigan siendo válidas después de que Render reinicie el servicio.

const crypto = require('crypto');
const mongoose = require('mongoose');
const User = require('../models/User');

const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 días

let cachedKey = null;
function getKey() {
  if (cachedKey) return cachedKey;

  const base = process.env.AUTH_SECRET || process.env.STRIPE_SECRET_KEY || process.env.MONGODB_URI;
  if (!base) {
    throw new Error('Falta AUTH_SECRET para firmar las sesiones.');
  }
  if (!process.env.AUTH_SECRET) {
    console.warn('⚠️  Define AUTH_SECRET en Render para firmar las sesiones con una clave propia.');
  }

  cachedKey = crypto.createHash('sha256').update(`entrada-auth-v1:${base}`).digest();
  return cachedKey;
}

function firmar(cuerpo) {
  return crypto.createHmac('sha256', getKey()).update(cuerpo).digest('base64url');
}

// Devuelve un token con forma "<datos>.<firma>"
function crearToken(userId) {
  const cuerpo = Buffer.from(
    JSON.stringify({ sub: String(userId), exp: Date.now() + TOKEN_TTL_MS })
  ).toString('base64url');
  return `${cuerpo}.${firmar(cuerpo)}`;
}

// Devuelve el id del usuario si el token es auténtico y no ha vencido; si no, null
function verificarToken(token) {
  if (typeof token !== 'string') return null;

  const partes = token.split('.');
  if (partes.length !== 2) return null;

  const [cuerpo, firma] = partes;
  const esperada = firmar(cuerpo);

  const a = Buffer.from(firma);
  const b = Buffer.from(esperada);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const datos = JSON.parse(Buffer.from(cuerpo, 'base64url').toString('utf8'));
    if (!datos || typeof datos.sub !== 'string' || typeof datos.exp !== 'number') return null;
    if (datos.exp < Date.now()) return null;
    return datos.sub;
  } catch {
    return null;
  }
}

// Middleware: exige "Authorization: Bearer <token>" y deja el usuario en req.user
async function requireAuth(req, res, next) {
  try {
    const [esquema, token] = String(req.headers.authorization || '').split(' ');
    const userId = esquema === 'Bearer' ? verificarToken(token) : null;

    if (!userId || !mongoose.isValidObjectId(userId)) {
      return res.status(401).json({ message: 'Inicia sesión para continuar.' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(401).json({ message: 'Inicia sesión para continuar.' });
    }
    if (!user.verificado) {
      return res.status(403).json({ message: 'Primero verifica tu correo para continuar.' });
    }

    req.user = user;
    return next();
  } catch (error) {
    console.error('Error en requireAuth:', error);
    return res.status(500).json({ message: 'No se pudo validar tu sesión.' });
  }
}

module.exports = { crearToken, verificarToken, requireAuth };
