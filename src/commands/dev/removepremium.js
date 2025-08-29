const { SlashCommandBuilder, PermissionFlagsBits } = require("discord.js");
const Guild = require("../../database/models/Guild");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("removepremium")
    .setDescription("Remove premium status from this guild (admin only)")
    .setDescriptionLocalization(
      "en-US",
      "Remove premium status from this guild (admin only)"
    )
    .setDescriptionLocalization(
      "pl",
      "Usuń status premium z tego serwera (tylko admin)"
    )
    .setDefaultMemberPermissions(0), // No default permissions - owner only
  category: "admin",
  async execute(interaction) {
    const { client, guild, user } = interaction;

    // Check if user is bot owner
    if (user.id !== client.config.BOT_OWNER_ID) {
      return interaction.editReply({
        content:
          "You do not have permission to use this command. Only the bot owner can execute this command.",
      });
    }

    try {
      const existingGuild = await Guild.findOne({ guildId: guild.id });

      if (!existingGuild || !existingGuild.isPremium) {
        return interaction.editReply({
          content: client.i18n.t("commands.removepremium.notPremium", {
            lng: interaction.locale,
          }),
        });
      }

      await Guild.findOneAndUpdate(
        { guildId: guild.id },
        {
          isPremium: false,
          premiumExpiration: null,
        },
        { upsert: true, new: true }
      );

      await interaction.editReply({
        content: client.i18n.t("commands.removepremium.success", {
          lng: interaction.locale,
        }),
      });
    } catch (error) {
      client.errorManager.handleError(error, {
        context: "Remove premium command",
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
