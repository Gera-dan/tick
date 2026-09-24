// Envío de correo con la Gmail API (HTTPS). No usa SMTP, así que funciona en
// el plan gratuito de Render. No requiere instalar paquetes.
//
// Variables de entorno necesarias en Render:
//   GOOGLE_CLIENT_ID      -> ID de cliente OAuth
//   GOOGLE_CLIENT_SECRET  -> secreto de cliente OAuth
//   GOOGLE_REFRESH_TOKEN  -> refresh token de la cuenta que enviará los correos
//   MAIL_FROM             -> la dirección de Gmail que autorizó (mismo correo)
//   MAIL_FROM_NAME        -> (opcional) nombre visible, por defecto "Entrada"

const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const SEND_URL = 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send';

let cachedToken = null;
let cachedTokenExpiresAt = 0;

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Evita inyección de cabeceras (saltos de línea) en campos del correo
function limpiarCabecera(value) {
  return String(value).replace(/[\r\n]+/g, ' ').trim();
}

function base64Url(buffer) {
  return Buffer.from(buffer)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

async function obtenerAccessToken() {
  if (cachedToken && Date.now() < cachedTokenExpiresAt - 60_000) return cachedToken;

  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN } = process.env;
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !GOOGLE_REFRESH_TOKEN) {
    throw new Error('Faltan GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET o GOOGLE_REFRESH_TOKEN.');
  }

  const response = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: GOOGLE_CLIENT_ID,
      client_secret: GOOGLE_CLIENT_SECRET,
      refresh_token: GOOGLE_REFRESH_TOKEN,
      grant_type: 'refresh_token',
    }),
  });

  if (!response.ok) {
    const detalle = await response.text().catch(() => '');
    throw new Error(`Google OAuth respondió ${response.status}: ${detalle}`);
  }

  const data = await response.json();
  cachedToken = data.access_token;
  cachedTokenExpiresAt = Date.now() + (data.expires_in || 3600) * 1000;
  return cachedToken;
}

async function enviarCodigoVerificacion(correo, nombre, codigo) {
  const remitente = process.env.MAIL_FROM;
  if (!remitente) throw new Error('Falta la variable MAIL_FROM en el servidor.');

  const nombreRemitente = limpiarCabecera(process.env.MAIL_FROM_NAME || 'Entrada');
  const asunto = 'Tu código de verificación';

  const html = `
    <p>Hola ${escapeHtml(nombre)},</p>
    <p>Tu código de verificación es:</p>
    <h2 style="letter-spacing:4px">${escapeHtml(codigo)}</h2>
    <p>Vence en 15 minutos.</p>
  `;

  const mensaje = [
    `From: =?UTF-8?B?${Buffer.from(nombreRemitente).toString('base64')}?= <${limpiarCabecera(remitente)}>`,
    `To: ${limpiarCabecera(correo)}`,
    `Subject: =?UTF-8?B?${Buffer.from(asunto).toString('base64')}?=`,
    'MIME-Version: 1.0',
    'Content-Type: text/html; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    Buffer.from(html).toString('base64'),
  ].join('\r\n');

  const accessToken = await obtenerAccessToken();

  const response = await fetch(SEND_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ raw: base64Url(mensaje) }),
  });

  if (!response.ok) {
    const detalle = await response.text().catch(() => '');
    throw new Error(`Gmail API respondió ${response.status}: ${detalle}`);
  }
}

module.exports = { enviarCodigoVerificacion };