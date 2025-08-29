const { SlashCommandBuilder } = require("discord.js");
const Guild = require("../../database/models/Guild");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("checkpremium")
    .setDescription("Check premium status for this guild")
    .setDescriptionLocalization("en-US", "Check premium status for this guild")
    .setDescriptionLocalization(
      "pl",
      "Sprawdź status premium dla tego serwera"
    ),
  category: "admin",
  async execute(interaction) {
    const { client, guild } = interaction;

    try {
      const existingGuild = await Guild.findOne({ guildId: guild.id });
      const now = new Date();

      if (!existingGuild || !existingGuild.isPremium) {
        const message = client.i18n.t("commands.checkpremium.notPremium", {
          lng: interaction.locale,
        });
        // Fallback if translation fails
        const finalMessage =
          message && message !== "commands.checkpremium.notPremium"
            ? message
            : "This guild doesn't have premium status.";
        return interaction.editReply({
          content: finalMessage,
        });
      }

      if (existingGuild.premiumExpiration <= now) {
        // Premium expired, update database
        await Guild.findOneAndUpdate(
          { guildId: guild.id },
          { isPremium: false },
          { new: true }
        );

        const message = client.i18n.t("commands.checkpremium.expired", {
          expiration: existingGuild.premiumExpiration.toLocaleDateString(),
          lng: interaction.locale,
        });
        const finalMessage =
          message && message !== "commands.checkpremium.expired"
            ? message
            : `This guild's premium status expired on ${existingGuild.premiumExpiration.toLocaleDateString()}.`;
        return interaction.editReply({
          content: finalMessage,
        });
      }

      const message = client.i18n.t("commands.checkpremium.premium", {
        expiration: existingGuild.premiumExpiration.toLocaleDateString(),
        lng: interaction.locale,
      });
      const finalMessage =
        message && message !== "commands.checkpremium.premium"
          ? message
          : `This guild has premium status until ${existingGuild.premiumExpiration.toLocaleDateString()}.`;
      await interaction.editReply({
        content: finalMessage,
      });
    } catch (error) {
      client.errorManager.handleError(error, {
        context: "Check premium command",
      });
      // Use editReply since interaction is already deferred in main handler
      try {
        const errorMessage = client.i18n.t("errors.generic", {
          lng: interaction.locale,
        });
        const finalErrorMessage =
          errorMessage && errorMessage !== "errors.generic"
            ? errorMessage
            : "An error occurred while checking premium status.";
        await interaction.editReply({
          content: finalErrorMessage,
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
