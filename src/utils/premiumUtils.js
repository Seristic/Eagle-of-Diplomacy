const Guild = require("../database/models/Guild");

/**
 * Check if a guild has active premium status
 * @param {string} guildId - The guild ID to check
 * @returns {Promise<boolean>} - True if guild has active premium, false otherwise
 */
async function checkPremiumStatus(guildId) {
  try {
    const guild = await Guild.findOne({ guildId });

    if (!guild || !guild.isPremium) {
      return false;
    }

    const now = new Date();
    if (guild.premiumExpiration <= now) {
      // Premium expired, update database
      await Guild.findOneAndUpdate(
        { guildId },
        { isPremium: false },
        { new: true }
      );
      return false;
    }

    return true;
  } catch (error) {
    console.error("Error checking premium status:", error);
    return false;
  }
}

/**
 * Get premium expiration date for a guild
 * @param {string} guildId - The guild ID to check
 * @returns {Promise<Date|null>} - Expiration date if premium is active, null otherwise
 */
async function getPremiumExpiration(guildId) {
  try {
    const guild = await Guild.findOne({ guildId });

    if (!guild || !guild.isPremium) {
      return null;
    }

    const now = new Date();
    if (guild.premiumExpiration <= now) {
      // Premium expired, update database
      await Guild.findOneAndUpdate(
        { guildId },
        { isPremium: false },
        { new: true }
      );
      return null;
    }

    return guild.premiumExpiration;
  } catch (error) {
    console.error("Error getting premium expiration:", error);
    return null;
  }
}

module.exports = {
  checkPremiumStatus,
  getPremiumExpiration,
};
