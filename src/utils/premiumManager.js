const PremiumCode = require("../database/models/PremiumCode");
const Guild = require("../database/models/Guild");

/**
 * Generate a unique premium code
 * @param {number} length - Length of the code
 * @returns {Promise<string>} - Generated unique code
 */
async function generateUniqueCode(length = 12) {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let code;
  let attempts = 0;
  const maxAttempts = 100; // Prevent infinite loops

  do {
    code = "";
    for (let i = 0; i < length; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    attempts++;

    if (attempts >= maxAttempts) {
      throw new Error("Failed to generate unique code after maximum attempts");
    }
  } while (await codeExists(code));

  return code;
}

/**
 * Check if a code already exists
 * @param {string} code - Code to check
 * @returns {boolean} - True if code exists
 */
async function codeExists(code) {
  try {
    const existing = await PremiumCode.findOne({ code: code.toUpperCase() });
    return !!existing;
  } catch (error) {
    console.error("Error checking code existence:", error);
    return false;
  }
}

/**
 * Parse duration string to milliseconds
 * @param {string} duration - Duration string (e.g., "30d", "1w", "1m", "1y")
 * @returns {number|null} - Duration in milliseconds or null if invalid
 */
function parseDuration(duration) {
  const durationRegex = /^(\d+)([dwmy])$/i;
  const match = duration.match(durationRegex);

  if (!match) return null;

  const value = parseInt(match[1]);
  const unit = match[2].toLowerCase();
  let milliseconds = 0;

  switch (unit) {
    case "d":
      milliseconds = value * 24 * 60 * 60 * 1000;
      break;
    case "w":
      milliseconds = value * 7 * 24 * 60 * 60 * 1000;
      break;
    case "m":
      milliseconds = value * 30 * 24 * 60 * 60 * 1000;
      break;
    case "y":
      milliseconds = value * 365 * 24 * 60 * 60 * 1000;
      break;
    default:
      return null;
  }

  return milliseconds;
}

/**
 * Format duration from milliseconds to human readable string
 * @param {number} milliseconds - Duration in milliseconds
 * @returns {string} - Human readable duration
 */
function formatDuration(milliseconds) {
  const seconds = Math.floor(milliseconds / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  const weeks = Math.floor(days / 7);
  const months = Math.floor(days / 30);
  const years = Math.floor(days / 365);

  if (years > 0) return `${years} year${years > 1 ? "s" : ""}`;
  if (months > 0) return `${months} month${months > 1 ? "s" : ""}`;
  if (weeks > 0) return `${weeks} week${weeks > 1 ? "s" : ""}`;
  if (days > 0) return `${days} day${days > 1 ? "s" : ""}`;
  if (hours > 0) return `${hours} hour${hours > 1 ? "s" : ""}`;
  if (minutes > 0) return `${minutes} minute${minutes > 1 ? "s" : ""}`;
  return `${seconds} second${seconds > 1 ? "s" : ""}`;
}

/**
 * Add premium to a guild
 * @param {string} guildId - Guild ID
 * @param {number} duration - Duration in milliseconds
 * @returns {Promise<Object>} - Result object
 */
async function addGuildPremium(guildId, duration) {
  try {
    const expirationDate = new Date(Date.now() + duration);

    const guild = await Guild.findOneAndUpdate(
      { guildId },
      {
        isPremium: true,
        premiumExpiration: expirationDate,
      },
      { upsert: true, new: true }
    );

    return {
      success: true,
      guild,
      expiration: expirationDate,
      duration: formatDuration(duration),
    };
  } catch (error) {
    console.error("Error adding guild premium:", error);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Remove premium from a guild
 * @param {string} guildId - Guild ID
 * @returns {Promise<Object>} - Result object
 */
async function removeGuildPremium(guildId) {
  try {
    const guild = await Guild.findOneAndUpdate(
      { guildId },
      {
        isPremium: false,
        premiumExpiration: null,
      },
      { new: true }
    );

    return {
      success: true,
      guild,
    };
  } catch (error) {
    console.error("Error removing guild premium:", error);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Get all premium guilds
 * @returns {Promise<Array>} - Array of premium guilds
 */
async function getPremiumGuilds() {
  try {
    // Add timeout to prevent hanging
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error("Database query timeout")), 5000)
    );

    const queryPromise = Guild.find({
      isPremium: true,
      premiumExpiration: { $gt: new Date() },
    }).sort({ premiumExpiration: 1 });

    const guilds = await Promise.race([queryPromise, timeoutPromise]);

    return guilds.map((guild) => ({
      guildId: guild.guildId,
      language: guild.language,
      premiumExpiration: guild.premiumExpiration,
      timeRemaining: formatDuration(guild.premiumExpiration - Date.now()),
    }));
  } catch (error) {
    console.error("Error getting premium guilds:", error);
    return [];
  }
}

/**
 * Create a new premium code
 * @param {string} userId - Discord user ID who created the code
 * @param {number} duration - Duration in milliseconds
 * @param {number} maxUses - Maximum uses for the code
 * @returns {Promise<Object>} - Result object with the created code
 */
async function createPremiumCode(userId, duration, maxUses = 1) {
  try {
    // Add timeout to prevent hanging
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(
        () => reject(new Error("Premium code creation timeout")),
        10000
      )
    );

    const createPromise = async () => {
      const code = await generateUniqueCode();
      const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // Codes expire in 30 days

      const premiumCode = new PremiumCode({
        code,
        duration,
        maxUses,
        createdBy: userId,
        expiresAt,
      });

      await premiumCode.save();

      return {
        success: true,
        code: premiumCode,
        formattedCode: code,
        duration: formatDuration(duration),
      };
    };

    return await Promise.race([createPromise(), timeoutPromise]);
  } catch (error) {
    console.error("Error creating premium code:", error);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Get all premium codes
 * @returns {Promise<Array>} - Array of premium codes
 */
async function getPremiumCodes() {
  try {
    // Add timeout to prevent hanging
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error("Database query timeout")), 5000)
    );

    const queryPromise = PremiumCode.find({ isActive: true }).sort({
      createdAt: -1,
    });

    const codes = await Promise.race([queryPromise, timeoutPromise]);

    return codes.map((code) => ({
      code: code.code,
      duration: formatDuration(code.duration),
      maxUses: code.maxUses,
      usedCount: code.usedCount,
      createdBy: code.createdBy,
      createdAt: code.createdAt,
      expiresAt: code.expiresAt,
      isExpired: code.expiresAt < new Date(),
      usesLeft: code.maxUses - code.usedCount,
    }));
  } catch (error) {
    console.error("Error getting premium codes:", error);
    return [];
  }
}

/**
 * Remove a premium code
 * @param {string} code - Code to remove
 * @returns {Promise<Object>} - Result object
 */
async function removePremiumCode(code) {
  try {
    const result = await PremiumCode.findOneAndDelete({
      code: code.toUpperCase(),
    });

    if (!result) {
      return {
        success: false,
        error: "Code not found",
      };
    }

    return {
      success: true,
      code: result,
    };
  } catch (error) {
    console.error("Error removing premium code:", error);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Redeem a premium code
 * @param {string} code - Code to redeem
 * @param {string} userId - Discord user ID
 * @param {string} guildId - Guild ID
 * @returns {Promise<Object>} - Result object
 */
async function redeemPremiumCode(code, userId, guildId) {
  try {
    const premiumCode = await PremiumCode.findOne({
      code: code.toUpperCase(),
      isActive: true,
    });

    if (!premiumCode) {
      return {
        success: false,
        error: "Invalid or inactive code",
      };
    }

    if (premiumCode.expiresAt < new Date()) {
      return {
        success: false,
        error: "Code has expired",
      };
    }

    if (premiumCode.usedCount >= premiumCode.maxUses) {
      return {
        success: false,
        error: "Code has reached maximum uses",
      };
    }

    // Check if user already used this code
    const alreadyUsed = premiumCode.usedBy.some((use) => use.userId === userId);
    if (alreadyUsed) {
      return {
        success: false,
        error: "You have already used this code",
      };
    }

    // Add premium to guild
    const addResult = await addGuildPremium(guildId, premiumCode.duration);
    if (!addResult.success) {
      return {
        success: false,
        error: "Failed to add premium to guild: " + addResult.error,
      };
    }

    // Update code usage
    premiumCode.usedCount += 1;
    premiumCode.usedBy.push({
      userId,
      guildId,
      usedAt: new Date(),
    });

    if (premiumCode.usedCount >= premiumCode.maxUses) {
      premiumCode.isActive = false;
    }

    await premiumCode.save();

    return {
      success: true,
      code: premiumCode,
      guild: addResult.guild,
      duration: addResult.duration,
    };
  } catch (error) {
    console.error("Error redeeming premium code:", error);
    return {
      success: false,
      error: error.message,
    };
  }
}

module.exports = {
  generateUniqueCode,
  parseDuration,
  formatDuration,
  addGuildPremium,
  removeGuildPremium,
  getPremiumGuilds,
  createPremiumCode,
  getPremiumCodes,
  removePremiumCode,
  redeemPremiumCode,
};
