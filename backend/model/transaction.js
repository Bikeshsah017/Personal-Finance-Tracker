const mongoose = require("mongoose");

module.exports = function transactionModel(name, field) {
  const schema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    icon: String,
    description: { type: String, maxlength: 100 },
    [field]: { type: String, required: true, maxlength: 60 },
    currency: { type: String, enum: ["NPR"], default: "NPR" },
    amount: { type: Number, required: true, min: 0.01, max: 999999999.99 },
    date: { type: Date, required: true },
    expiresAt: { type: Date, expires: 0 }
  }, { timestamps: true });
  schema.index({ userId: 1, date: -1 });
  return mongoose.model(name, schema);
};
