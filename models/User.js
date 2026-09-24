const mongoose = require('mongoose');
const crypto = require('crypto');
const { promisify } = require('util');

const scryptAsync = promisify(crypto.scrypt);
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SALT_BYTES = 16;
const KEY_LENGTH = 64;
const SCRYPT_DIGEST = 'sha512';

const userSchema = new mongoose.Schema(
  {
    nombre: {
      type: String,
      required: [true, 'El nombre es obligatorio'],
      trim: true,
    },
    correo: {
      type: String,
      required: [true, 'El correo es obligatorio'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [EMAIL_REGEX, 'El correo no tiene un formato válido'],
    },
    password: {
      type: String,
      required: [true, 'La contraseña es obligatoria'],
      minlength: [8, 'La contraseña debe tener al menos 8 caracteres'],
      select: false,
    },
    // --- Verificación de correo ---
    verificado: {
      type: Boolean,
      default: false,
    },
    // Código de 6 dígitos ya cifrado (nunca se guarda el número real)
    codigoVerificacion: {
      type: String,
      select: false,
    },
    codigoExpira: {
      type: Date,
      select: false,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_, ret) => {
        delete ret.password;
        delete ret.codigoVerificacion;
        delete ret.codigoExpira;
        delete ret.__v;
        return ret;
      },
    },
    toObject: {
      transform: (_, ret) => {
        delete ret.password;
        delete ret.codigoVerificacion;
        delete ret.codigoExpira;
        delete ret.__v;
        return ret;
      },
    },
  }
);

userSchema.statics.hashPassword = async function hashPassword(plainPassword) {
  const salt = crypto.randomBytes(SALT_BYTES).toString('hex');
  const derivedKey = await scryptAsync(plainPassword, salt, KEY_LENGTH, { N: 16384, r: 8, p: 1 });
  return `${salt}:${derivedKey.toString('hex')}`;
};

userSchema.statics.verifyPassword = async function verifyPassword(plainPassword, storedPassword) {
  if (!storedPassword || !storedPassword.includes(':')) return false;

  const [salt, storedHash] = storedPassword.split(':');
  if (!salt || !storedHash) return false;

  const derivedKey = await scryptAsync(plainPassword, salt, KEY_LENGTH, { N: 16384, r: 8, p: 1 });
  const derivedBuffer = Buffer.from(derivedKey.toString('hex'), 'hex');
  const storedBuffer = Buffer.from(storedHash, 'hex');

  if (derivedBuffer.length !== storedBuffer.length) return false;
  return crypto.timingSafeEqual(derivedBuffer, storedBuffer);
};

// Genera un código de 6 dígitos.
// 'codigo' es el número real (se manda por correo).
// 'codigoCifrado' es lo único que se guarda en la base de datos.
userSchema.statics.generarCodigoVerificacion = async function generarCodigoVerificacion() {
  const codigo = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
  const codigoCifrado = await this.hashPassword(codigo);
  return { codigo, codigoCifrado };
};

// Compara el código escrito contra el guardado y revisa que no haya expirado.
// Requiere haber cargado el usuario con .select('+codigoVerificacion +codigoExpira')
userSchema.methods.verificarCodigo = async function verificarCodigo(codigoIngresado) {
  if (!this.codigoVerificacion || !this.codigoExpira) return false;
  if (this.codigoExpira.getTime() < Date.now()) return false;

  return this.constructor.verifyPassword(String(codigoIngresado).trim(), this.codigoVerificacion);
};

userSchema.pre('save', async function handlePasswordHash(next) {
  try {
    if (!this.isModified('password')) {
      return next();
    }

    this.password = await this.constructor.hashPassword(this.password);
    return next();
  } catch (error) {
    return next(error);
  }
});

module.exports = mongoose.model('User', userSchema);