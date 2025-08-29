const {
  createPremiumCode,
  parseDuration,
} = require("./src/utils/premiumManager");
const mongoose = require("mongoose");

async function test() {
  try {
    // Connect to MongoDB (assuming it's running)
    await mongoose.connect(
      process.env.DATABASE_URL || "mongodb://localhost:27017/discordbot"
    );
    console.log("Connected to MongoDB");

    // Test duration parsing
    const duration = parseDuration("30d");
    console.log("Parsed duration (30d):", duration, "ms");

    // Test code generation
    const result = await createPremiumCode("123456789", duration, 1);
    console.log("Code generation result:", result);

    if (result.success) {
      console.log("✅ Premium code generated successfully!");
      console.log("Code:", result.formattedCode);
      console.log("Duration:", result.duration);
    } else {
      console.log("❌ Code generation failed:", result.error);
    }

    await mongoose.disconnect();
  } catch (error) {
    console.error("Test failed:", error);
  }
}

test();
