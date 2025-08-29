const mongoose = require("mongoose");
const config = require("../../config.json");

async function connectDB() {
  try {
    await mongoose.connect(config.DATABASE_URL, {
      serverSelectionTimeoutMS: 30000, // 30s timeout
      maxPoolSize: 10,
      socketTimeoutMS: 45000,
      connectTimeoutMS: 10000,
      retryWrites: true,
      w: "majority",
      autoCreate: true, // Enable auto-creation of database and collections
    });

    // Initialize default guild if not exists
    const Guild = require("./models/Guild");
    const defaultGuild = await Guild.findOne({ guildId: config.DEV_GUILD_ID });
    if (!defaultGuild) {
      await Guild.create({ guildId: config.DEV_GUILD_ID, language: "en" });
      console.log("Created default guild entry in bot-template database");
    }
  } catch (error) {
    console.error("MongoDB connection failed:", error);
    throw error;
  }

  mongoose.connection.on("error", (err) =>
    console.error("MongoDB connection error:", err)
  );
  mongoose.connection.on("connected", () =>
    console.log("MongoDB connected to bot-template")
  );
}

module.exports = { connectDB };
