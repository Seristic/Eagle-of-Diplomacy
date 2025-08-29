const { Schema, model } = require("mongoose");

const premiumCodeSchema = new Schema({
  code: { type: String, required: true, unique: true },
  duration: { type: Number, required: true }, // Duration in milliseconds
  maxUses: { type: Number, default: 1 }, // How many times the code can be used
  usedCount: { type: Number, default: 0 }, // How many times it's been used
  createdBy: { type: String, required: true }, // Discord user ID who created it
  createdAt: { type: Date, default: Date.now },
  expiresAt: { type: Date, default: null }, // When the code expires
  isActive: { type: Boolean, default: true },
  usedBy: [
    {
      // Array of users who used this code
      userId: String,
      guildId: String,
      usedAt: Date,
    },
  ],
});

module.exports = model("PremiumCode", premiumCodeSchema);
