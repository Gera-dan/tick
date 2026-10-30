const mongoose = require('mongoose');

const boletoSchema = new mongoose.Schema(
  {
    // Código único que va dentro del QR
    codigo: { type: String, required: true },
    usado: { type: Boolean, default: false },
    usadoEn: { type: Date },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    evento: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
    usuario: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

    // Copia de los datos al momento de comprar (por si el evento cambia después)
    nombreEvento: { type: String, required: true },
    fechaEvento: { type: Date },
    ubicacionEvento: { type: String },

    cantidad: { type: Number, required: true, min: 1 },
    precioUnitario: { type: Number, required: true }, // MXN
    cargoServicio: { type: Number, required: true }, // MXN
    total: { type: Number, required: true }, // MXN
    moneda: { type: String, default: 'mxn' },

    titular: { type: String, required: true, trim: true },
    asistente: { type: String, trim: true, default: '' },
    telefono: { type: String, trim: true, default: '' },

    stripeSessionId: { type: String, required: true, unique: true },
    stripePaymentIntent: { type: String, default: '' },

    estado: {
      type: String,
      enum: ['pendiente', 'procesando', 'pagada', 'expirada', 'reembolsada', 'error_inventario'],
      default: 'pendiente',
    },
    inventarioDescontado: { type: Boolean, default: false },

    folio: { type: String, default: '' },
    boletos: { type: [boletoSchema], default: [] },
    correoEnviado: { type: Boolean, default: false },
  },
  { timestamps: true }
);

orderSchema.index({ 'boletos.codigo': 1 }, { unique: true, sparse: true });

module.exports = mongoose.model('Order', orderSchema);
