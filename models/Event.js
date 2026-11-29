const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema(
  {
    nombre: {
      type: String,
      required: [true, 'El nombre del evento es obligatorio'],
      trim: true,
    },
    categoria: {
      type: String,
      required: [true, 'La categoría del evento es obligatoria'],
      trim: true,
    },
    fechaHora: {
      type: Date,
      required: [true, 'La fecha y hora del evento son obligatorias'],
    },
    ubicacion: {
      type: String,
      required: [true, 'La ubicación del evento es obligatoria'],
      trim: true,
    },
    descripcion: {
      type: String,
      required: [true, 'La descripción del evento es obligatoria'],
    },
    precioBoleto: {
      type: Number,
      required: [true, 'El precio del boleto es obligatorio'],
      min: [0, 'El precio no puede ser negativo'],
    },
    cantidadBoletos: {
      type: Number,
      required: [true, 'La cantidad de boletos es obligatoria'],
      min: [0, 'La cantidad de boletos no puede ser negativa'],
    },
    imagen: {
      type: String, // URL de la imagen del evento
      default: '',
    },
    // --- Verificación con la XIAO ---
    estadoVerificacion: {
      type: String,
      enum: ['pendiente', 'verificado', 'rechazado'],
      default: 'pendiente',
      index: true,
    },
    verificadoEn: {
      type: Date,
    },
  },
  {
    timestamps: true, // agrega createdAt y updatedAt automáticamente
  }
);

module.exports = mongoose.model('Event', eventSchema);
