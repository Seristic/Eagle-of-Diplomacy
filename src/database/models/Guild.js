const { Schema, model } = require("mongoose");

const guildSchema = new Schema({
  guildId: { type: String, required: true, unique: true },
  language: { type: String, default: "en" },
  isPremium: { type: Boolean, default: false },
  premiumExpiration: { type: Date },
});

module.exports = model("Guild", guildSchema);
