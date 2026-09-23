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
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_, ret) => {
        delete ret.password;
        delete ret.__v;
        return ret;
      },
    },
    toObject: {
      transform: (_, ret) => {
        delete ret.password;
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
