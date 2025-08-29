const { Schema, model } = require("mongoose");

const userSchema = new Schema({
  userId: { type: String, required: true },
  language: { type: String, default: "en" },
  isPremium: { type: Boolean, default: false },
  premiumExpiration: { type: Date },
});

module.exports = model("User", userSchema);
