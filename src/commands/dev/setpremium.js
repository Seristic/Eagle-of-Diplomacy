const { SlashCommandBuilder, PermissionFlagsBits } = require("discord.js");
const Guild = require("../../database/models/Guild");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("setpremium")
    .setDescription("Set premium status for this guild (admin only)")
    .setDescriptionLocalization(
      "en-US",
      "Set premium status for this guild (admin only)"
    )
    .setDescriptionLocalization(
      "pl",
      "Ustaw status premium dla tego serwera (tylko admin)"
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
    const { client, guild, options, user } = interaction;

    // Check if user is bot owner
    if (user.id !== client.config.BOT_OWNER_ID) {
      return interaction.editReply({
        content:
          "You do not have permission to use this command. Only the bot owner can execute this command.",
      });
    }

    const duration = options.getString("duration");

    // Parse duration
    const durationRegex = /^(\d+)([dwmy])$/i;
    const match = duration.match(durationRegex);

    if (!match) {
      return interaction.editReply({
        content: client.i18n.t("commands.setpremium.invalidDuration", {
          lng: interaction.locale,
        }),
      });
    }

    const value = parseInt(match[1]);
    const unit = match[2].toLowerCase();

    // Calculate expiration date
    const now = new Date();
    let expirationDate;

    switch (unit) {
      case "d":
        expirationDate = new Date(now.getTime() + value * 24 * 60 * 60 * 1000);
        break;
      case "w":
        expirationDate = new Date(
          now.getTime() + value * 7 * 24 * 60 * 60 * 1000
        );
        break;
      case "m":
        expirationDate = new Date(
          now.getTime() + value * 30 * 24 * 60 * 60 * 1000
        );
        break;
      case "y":
        expirationDate = new Date(
          now.getTime() + value * 365 * 24 * 60 * 60 * 1000
        );
        break;
      default:
        return interaction.editReply({
          content: client.i18n.t("commands.setpremium.invalidDuration", {
            lng: interaction.locale,
          }),
        });
    }

    try {
      const existingGuild = await Guild.findOne({ guildId: guild.id });

      if (
        existingGuild &&
        existingGuild.isPremium &&
        existingGuild.premiumExpiration > now
      ) {
        return interaction.editReply({
          content: client.i18n.t("commands.setpremium.alreadyPremium", {
            expiration: existingGuild.premiumExpiration.toLocaleDateString(),
            lng: interaction.locale,
          }),
        });
      }

      await Guild.findOneAndUpdate(
        { guildId: guild.id },
        {
          isPremium: true,
          premiumExpiration: expirationDate,
        },
        { upsert: true, new: true }
      );

      await interaction.editReply({
        content: client.i18n.t("commands.setpremium.success", {
          expiration: expirationDate.toLocaleDateString(),
          lng: interaction.locale,
        }),
      });
    } catch (error) {
      client.errorManager.handleError(error, {
        context: "Set premium command",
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
