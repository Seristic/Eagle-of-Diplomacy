const { SlashCommandBuilder } = require("discord.js");
const { redeemPremiumCode } = require("../../utils/premiumManager");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("premium-redeem")
    .setDescription("Redeem a premium code")
    .setDescriptionLocalization("en-US", "Redeem a premium code")
    .setDescriptionLocalization("pl", "Zrealizuj kod premium")
    .addStringOption((option) =>
      option
        .setName("code")
        .setDescription("The premium code to redeem")
        .setDescriptionLocalization("en-US", "The premium code to redeem")
        .setDescriptionLocalization("pl", "Kod premium do zrealizowania")
        .setRequired(true)
    ),
  category: "general",
  async execute(interaction) {
    const { client, guild, options } = interaction;
    const code = options.getString("code");

    if (!code || code.trim().length === 0) {
      return interaction.editReply({
        content: client.i18n.t("commands.premium.redeem.provideCode", {
          lng: interaction.locale,
        }),
      });
    }

    try {
      const result = await redeemPremiumCode(
        code.trim(),
        interaction.user.id,
        guild.id
      );

      if (!result.success) {
        let errorMessage = "commands.premium.redeem.invalidCode";

        switch (result.error) {
          case "Invalid or inactive code":
            errorMessage = "commands.premium.redeem.invalidCode";
            break;
          case "Code has expired":
            errorMessage = "commands.premium.redeem.codeExpired";
            break;
          case "Code has reached maximum uses":
            errorMessage = "commands.premium.redeem.maxUsesReached";
            break;
          case "You have already used this code":
            errorMessage = "commands.premium.redeem.alreadyUsed";
            break;
          default:
            errorMessage = "commands.premium.redeem.invalidCode";
        }

        return interaction.editReply({
          content: client.i18n.t(errorMessage, {
            lng: interaction.locale,
          }),
        });
      }

      await interaction.editReply({
        content: client.i18n.t("commands.premium.redeem.success", {
          duration: result.duration,
          lng: interaction.locale,
        }),
      });
    } catch (error) {
      client.errorManager.handleError(error, {
        commandName: "premium-redeem",
        userId: interaction.user.id,
        guildId: interaction.guildId,
        channelId: interaction.channelId,
        interactionType: interaction.type,
        codeProvided: code,
        context: "Premium code redemption failed",
        userTag: interaction.user.tag,
        guildName: interaction.guild?.name || "DM",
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
