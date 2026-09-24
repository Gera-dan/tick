const nodemailer = require('nodemailer');

const puerto = Number(process.env.SMTP_PORT) || 587;

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: puerto,
  secure: puerto === 465,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

async function enviarCodigoVerificacion(correo, nombre, codigo) {
  await transporter.sendMail({
    from: process.env.MAIL_FROM || process.env.SMTP_USER,
    to: correo,
    subject: 'Tu código de verificación',
    html: `
      <p>Hola ${nombre},</p>
      <p>Tu código de verificación es:</p>
      <h2 style="letter-spacing:4px">${codigo}</h2>
      <p>Vence en 15 minutos.</p>
    `,
  });
}

module.exports = { enviarCodigoVerificacion };