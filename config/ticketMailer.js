// Envío de los boletos con QR por la API HTTPS de Brevo (igual que config/mailer.js).
// Usa las mismas variables que ya tienes en Render:
//   BREVO_API_KEY, MAIL_FROM, MAIL_FROM_NAME (opcional)
//
// Los QR se muestran en el correo desde una URL de tu servidor (/api/boletos/qr/<codigo>.png),
// porque Gmail/Outlook no muestran imágenes embebidas en base64. Además se adjuntan como PNG
// por si el correo bloquea imágenes remotas.

const QRCode = require('qrcode');

const BREVO_URL = 'https://api.brevo.com/v3/smtp/email';

function getBaseUrl() {
  return (
    process.env.BASE_URL ||
    process.env.RENDER_EXTERNAL_URL || // Render la define automáticamente
    `http://localhost:${process.env.PORT || 3000}`
  ).replace(/\/$/, '');
}

function escaparHtml(valor) {
  return String(valor ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatearFecha(fecha) {
  if (!fecha) return 'Fecha por confirmar';
  return new Date(fecha).toLocaleString('es-MX', {
    timeZone: 'America/Mexico_City',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatearMXN(monto) {
  return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(monto);
}

async function enviarBoletosPorCorreo({ correo, nombre, orden }) {
  const apiKey = process.env.BREVO_API_KEY;
  const remitente = process.env.MAIL_FROM;

  if (!apiKey || !remitente) {
    throw new Error('Faltan las variables BREVO_API_KEY o MAIL_FROM en el servidor.');
  }

  const base = getBaseUrl();
  const attachment = [];
  const bloquesBoletos = [];

  for (let i = 0; i < orden.boletos.length; i += 1) {
    const boleto = orden.boletos[i];
    const urlQr = `${base}/api/boletos/qr/${encodeURIComponent(boleto.codigo)}.png`;
    const png = await QRCode.toBuffer(boleto.codigo, { width: 320, margin: 2, errorCorrectionLevel: 'M' });

    attachment.push({ name: `boleto-${i + 1}-${boleto.codigo}.png`, content: png.toString('base64') });

    bloquesBoletos.push(`
      <div style="border:2px dashed #cbd5e1;border-radius:14px;padding:16px;margin:16px 0;text-align:center;background:#ffffff;">
        <div style="font-weight:700;color:#0f172a;margin-bottom:4px;">Boleto ${i + 1} de ${orden.boletos.length}</div>
        <img src="${escaparHtml(urlQr)}" alt="Código QR del boleto ${i + 1}" width="220" height="220" style="display:block;margin:8px auto;">
        <div style="font-family:monospace;font-size:14px;color:#334155;letter-spacing:1px;">${escaparHtml(boleto.codigo)}</div>
      </div>`);
  }

  const asistente = orden.asistente
    ? `<p style="margin:4px 0;"><strong>Asistente:</strong> ${escaparHtml(orden.asistente)}</p>`
    : '';

  const htmlContent = `
  <div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;background:#f8fafc;padding:24px;color:#0f172a;">
    <h1 style="font-size:22px;margin:0 0 8px;">¡Pago confirmado, ${escaparHtml(nombre)}!</h1>
    <p style="margin:0 0 16px;color:#475569;">Estos son tus boletos digitales. Presenta el código QR en la entrada del recinto.</p>

    <div style="background:#ffffff;border-radius:14px;padding:16px;border:1px solid #e2e8f0;">
      <h2 style="font-size:18px;margin:0 0 8px;">${escaparHtml(orden.nombreEvento)}</h2>
      <p style="margin:4px 0;"><strong>Fecha:</strong> ${escaparHtml(formatearFecha(orden.fechaEvento))}</p>
      <p style="margin:4px 0;"><strong>Lugar:</strong> ${escaparHtml(orden.ubicacionEvento || 'Por confirmar')}</p>
      <p style="margin:4px 0;"><strong>Folio:</strong> ${escaparHtml(orden.folio)}</p>
      ${asistente}
      <p style="margin:4px 0;"><strong>Total pagado:</strong> ${escaparHtml(formatearMXN(orden.total))}</p>
    </div>

    ${bloquesBoletos.join('')}

    <p style="font-size:12px;color:#64748b;">Si no ves los códigos QR, permite mostrar imágenes en tu correo o usa los archivos PNG adjuntos. Cada código QR es válido para un solo acceso; no lo compartas públicamente.</p>
  </div>`;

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
      subject: `Tus boletos para ${orden.nombreEvento} (${orden.folio})`,
      htmlContent,
      attachment,
    }),
  });

  if (!response.ok) {
    const detalle = await response.text().catch(() => '');
    throw new Error(`Brevo respondió ${response.status}: ${detalle}`);
  }
}

module.exports = { enviarBoletosPorCorreo };
