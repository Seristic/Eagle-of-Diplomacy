const { SlashCommandBuilder, PermissionFlagsBits } = require("discord.js");
const { removePremiumCode } = require("../../utils/premiumManager");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("premium-remove-code")
    .setDescription("Remove a premium code (admin only)")
    .setDescriptionLocalization("en-US", "Remove a premium code (admin only)")
    .setDescriptionLocalization("pl", "Usuń kod premium (tylko admin)")
    .addStringOption((option) =>
      option
        .setName("code")
        .setDescription("The premium code to remove")
        .setDescriptionLocalization("en-US", "The premium code to remove")
        .setDescriptionLocalization("pl", "Kod premium do usunięcia")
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

    const code = options.getString("code");

    if (!code || code.trim().length === 0) {
      return interaction.editReply({
        content: client.i18n.t("commands.premium.removecode.invalidCode", {
          lng: interaction.locale,
        }),
      });
    }

    try {
      const result = await removePremiumCode(code.trim());

      if (!result.success) {
        return interaction.editReply({
          content: client.i18n.t("commands.premium.removecode.notFound", {
            code: code.toUpperCase(),
            lng: interaction.locale,
          }),
        });
      }

      await interaction.editReply({
        content: client.i18n.t("commands.premium.removecode.success", {
          code: code.toUpperCase(),
          lng: interaction.locale,
        }),
      });
    } catch (error) {
      client.errorManager.handleError(error, {
        context: "Premium remove-code command",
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
