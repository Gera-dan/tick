// Envío de correo por API HTTPS (Brevo). No usa SMTP porque Render bloquea
// los puertos SMTP en el plan gratuito. No requiere instalar nodemailer.
//
// Variables de entorno necesarias en Render:
//   BREVO_API_KEY  -> API key de Brevo (empieza con "xkeysib-")
//   MAIL_FROM      -> correo remitente YA VERIFICADO en Brevo
//   MAIL_FROM_NAME -> (opcional) nombre que verá quien recibe

const BREVO_URL = 'https://api.brevo.com/v3/smtp/email';

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function enviarCodigoVerificacion(correo, nombre, codigo) {
  const apiKey = process.env.BREVO_API_KEY;
  const remitente = process.env.MAIL_FROM;

  if (!apiKey || !remitente) {
    throw new Error('Faltan las variables BREVO_API_KEY o MAIL_FROM en el servidor.');
  }

  const response = await fetch(BREVO_URL, {
    method: 'POST',
    headers: {
      'api-key': apiKey,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      sender: { name: process.env.MAIL_FROM_NAME || 'Entrada', email: remitente },
      to: [{ email: correo, name: nombre }],
      subject: 'Tu código de verificación',
      htmlContent: `
        <p>Hola ${escapeHtml(nombre)},</p>
        <p>Tu código de verificación es:</p>
        <h2 style="letter-spacing:4px">${escapeHtml(codigo)}</h2>
        <p>Vence en 15 minutos.</p>
      `,
    }),
  });

  if (!response.ok) {
    const detalle = await response.text().catch(() => '');
    throw new Error(`Brevo respondió ${response.status}: ${detalle}`);
  }
}

module.exports = { enviarCodigoVerificacion };