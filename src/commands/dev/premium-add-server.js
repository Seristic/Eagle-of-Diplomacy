const { SlashCommandBuilder, PermissionFlagsBits } = require("discord.js");
const {
  addGuildPremium,
  parseDuration,
} = require("../../utils/premiumManager");
const Guild = require("../../database/models/Guild");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("premium-add-server")
    .setDescription("Add premium to a specific server (admin only)")
    .setDescriptionLocalization(
      "en-US",
      "Add premium to a specific server (admin only)"
    )
    .setDescriptionLocalization(
      "pl",
      "Dodaj premium do konkretnego serwera (tylko admin)"
    )
    .addStringOption((option) =>
      option
        .setName("guild_id")
        .setDescription("The guild ID to add premium to")
        .setDescriptionLocalization("en-US", "The guild ID to add premium to")
        .setDescriptionLocalization(
          "pl",
          "ID serwera, do którego dodać premium"
        )
        .setRequired(true)
    )
    .addStringOption((option) =>
      option
        .setName("duration")
        .setDescription("Duration for premium (e.g., 30d, 1w, 1m, 1y)")
        .setDescriptionLocalization(
          "en-US",
          "Duration for premium (e.g., 30d, 1w, 1m, 1y)"
        )
        .setDescriptionLocalization(
          "pl",
          "Czas trwania premium (np. 30d, 1w, 1m, 1y)"
        )
        .setRequired(true)
    )
    .setDefaultMemberPermissions(0), // No default permissions - owner only
  category: "admin",
  async execute(interaction) {
    const { client, options, user } = interaction;

    // Check if user is bot owner
    if (user.id !== client.config.BOT_OWNER_ID) {
      return interaction.editReply({
        content:
          "You do not have permission to use this command. Only the bot owner can execute this command.",
      });
    }

    const guildId = options.getString("guild_id");
    const duration = options.getString("duration");

    // Validate guild ID format
    if (!/^\d{17,19}$/.test(guildId)) {
      return interaction.editReply({
        content: client.i18n.t("commands.premium.addserver.invalidGuildId", {
          lng: interaction.locale,
        }),
      });
    }

    const durationMs = parseDuration(duration);
    if (!durationMs) {
      return interaction.editReply({
        content: client.i18n.t("commands.premium.addserver.invalidDuration", {
          lng: interaction.locale,
        }),
      });
    }

    try {
      // Check if guild already has premium
      const existingGuild = await Guild.findOne({ guildId });
      if (
        existingGuild &&
        existingGuild.isPremium &&
        existingGuild.premiumExpiration > new Date()
      ) {
        return interaction.editReply({
          content: client.i18n.t("commands.premium.addserver.alreadyPremium", {
            guildId,
            expiration: existingGuild.premiumExpiration.toLocaleDateString(),
            lng: interaction.locale,
          }),
        });
      }

      const result = await addGuildPremium(guildId, durationMs);

      if (!result.success) {
        return interaction.editReply({
          content: client.i18n.t("errors.generic", { lng: interaction.locale }),
        });
      }

      await interaction.editReply({
        content: client.i18n.t("commands.premium.addserver.success", {
          guildId,
          duration: result.duration,
          expiration: result.expiration.toLocaleDateString(),
          lng: interaction.locale,
        }),
      });
    } catch (error) {
      client.errorManager.handleError(error, {
        context: "Premium add-server command",
      });

      // Use editReply since interaction is already deferred in main handler
      try {
        await interaction.editReply({
          content: client.i18n.t("errors.generic", { lng: interaction.locale }),
        });
      } catch (editError) {
        client.logger.error(
          "Failed to send error editReply:",
          editError.message
        );
      }
    }
  },
};
