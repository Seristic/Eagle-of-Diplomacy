const { SlashCommandBuilder, PermissionFlagsBits } = require("discord.js");
const { getPremiumCodes } = require("../../utils/premiumManager");

// Translation helper with fallback
const getTranslation = (client, key, options = {}) => {
  try {
    return client.i18n.t(key, { ...options, lng: options.lng || "en" });
  } catch (error) {
    client.logger.error(`Translation error for key ${key}:`, error);
    return `Translation error: ${key}`;
  }
};

module.exports = {
  data: new SlashCommandBuilder()
    .setName("premium-list-code")
    .setDescription("List all premium codes (admin only)")
    .setDescriptionLocalization("en-US", "List all premium codes (admin only)")
    .setDescriptionLocalization(
      "pl",
      "Wyświetl wszystkie kody premium (tylko admin)"
    )
    .setDefaultMemberPermissions(0), // No default permissions - owner only
  category: "admin",
  async execute(interaction) {
    const { client, user } = interaction;

    // Check if user is bot owner
    if (user.id !== client.config.BOT_OWNER_ID) {
      return interaction.editReply({
        content: getTranslation(client, "errors.noPermission", {
          lng: interaction.locale,
        }),
      });
    }

    try {
      const codes = await getPremiumCodes();

      if (!codes || codes.length === 0) {
        const noCodesMsg = getTranslation(
          client,
          "commands.premium.listcode.noCodes",
          {
            lng: interaction.locale,
          }
        );
        return interaction.editReply({
          content: noCodesMsg,
        });
      }

      let response = getTranslation(
        client,
        "commands.premium.listcode.header",
        {
          lng: interaction.locale,
        }
      );

      // Limit to first 10 codes to avoid message length issues
      const codesToShow = codes.slice(0, 10);
      codesToShow.forEach((code) => {
        const expiredText = code.isExpired
          ? getTranslation(client, "commands.premium.listcode.expired", {
              lng: interaction.locale,
            })
          : "";

        const codeItem = getTranslation(
          client,
          "commands.premium.listcode.codeItem",
          {
            code: code.code,
            duration: code.duration,
            usedCount: code.usedCount,
            maxUses: code.maxUses,
            expires: code.expiresAt.toLocaleDateString(),
            createdBy: code.createdBy,
            lng: interaction.locale,
          }
        );

        response += codeItem + expiredText + "\n";
      });

      // Add note if there are more codes
      if (codes.length > 10) {
        response += `\n**... and ${codes.length - 10} more codes**`;
      }

      // Ensure response is not too long for Discord
      if (response.length > 2000) {
        response = response.substring(0, 1990) + "\n\n**... (truncated)**";
      }

      await interaction.editReply({
        content: response,
      });
    } catch (error) {
      client.logger.error("Error in premium-list-code command:", error);
      client.errorManager.handleError(error, {
        commandName: "premium-list-code",
        userId: interaction.user.id,
        guildId: interaction.guildId,
        channelId: interaction.channelId,
        interactionType: interaction.type,
        context: "Premium code listing failed",
        userTag: interaction.user.tag,
        guildName: interaction.guild?.name || "DM",
      });

      // Use editReply since we already deferred
      try {
        const errorMsg = getTranslation(client, "errors.generic", {
          lng: interaction.locale,
        });
        await interaction.editReply({
          content: errorMsg,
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
