const { SlashCommandBuilder, PermissionFlagsBits } = require("discord.js");
const { removeGuildPremium } = require("../../utils/premiumManager");
const Guild = require("../../database/models/Guild");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("premium-remove-server")
    .setDescription("Remove premium from a specific server (admin only)")
    .setDescriptionLocalization(
      "en-US",
      "Remove premium from a specific server (admin only)"
    )
    .setDescriptionLocalization(
      "pl",
      "Usuń premium z konkretnego serwera (tylko admin)"
    )
    .addStringOption((option) =>
      option
        .setName("guild_id")
        .setDescription("The guild ID to remove premium from")
        .setDescriptionLocalization(
          "en-US",
          "The guild ID to remove premium from"
        )
        .setDescriptionLocalization(
          "pl",
          "ID serwera, z którego usunąć premium"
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

    // Validate guild ID format
    if (!/^\d{17,19}$/.test(guildId)) {
      return interaction.editReply({
        content: client.i18n.t("commands.premium.removeserver.invalidGuildId", {
          lng: interaction.locale,
        }),
      });
    }

    try {
      // Check if guild has premium
      const existingGuild = await Guild.findOne({ guildId });
      if (!existingGuild || !existingGuild.isPremium) {
        return interaction.editReply({
          content: client.i18n.t("commands.premium.removeserver.notPremium", {
            guildId,
            lng: interaction.locale,
          }),
        });
      }

      const result = await removeGuildPremium(guildId);

      if (!result.success) {
        return interaction.editReply({
          content: client.i18n.t("errors.generic", { lng: interaction.locale }),
        });
      }

      await interaction.editReply({
        content: client.i18n.t("commands.premium.removeserver.success", {
          guildId,
          lng: interaction.locale,
        }),
      });
    } catch (error) {
      client.errorManager.handleError(error, {
        context: "Premium remove-server command",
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
