const { SlashCommandBuilder, PermissionFlagsBits } = require("discord.js");
const {
  createPremiumCode,
  parseDuration,
} = require("../../utils/premiumManager");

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
    .setName("premium-generate")
    .setDescription("Generate a premium code (admin only)")
    .setDescriptionLocalization("en-US", "Generate a premium code (admin only)")
    .setDescriptionLocalization("pl", "Wygeneruj kod premium (tylko admin)")
    .addStringOption((option) =>
      option
        .setName("duration")
        .setDescription("Duration for the premium code (e.g., 30d, 1w, 1m, 1y)")
        .setDescriptionLocalization(
          "en-US",
          "Duration for the premium code (e.g., 30d, 1w, 1m, 1y)"
        )
        .setDescriptionLocalization(
          "pl",
          "Czas trwania kodu premium (np. 30d, 1w, 1m, 1y)"
        )
        .setRequired(true)
    )
    .addIntegerOption((option) =>
      option
        .setName("max_uses")
        .setDescription(
          "Maximum number of times this code can be used (default: 1)"
        )
        .setDescriptionLocalization(
          "en-US",
          "Maximum number of times this code can be used (default: 1)"
        )
        .setDescriptionLocalization(
          "pl",
          "Maksymalna liczba użyć tego kodu (domyślnie: 1)"
        )
        .setMinValue(1)
        .setMaxValue(100)
    )
    .setDefaultMemberPermissions(0), // No default permissions - owner only
  category: "admin",
  async execute(interaction) {
    const { client, options, user } = interaction;

    // Check if user is bot owner
    if (user.id !== client.config.BOT_OWNER_ID) {
      return interaction.editReply({
        content: getTranslation(client, "errors.noPermission", {
          lng: interaction.locale,
        }),
      });
    }

    const duration = options.getString("duration");
    const maxUses = options.getInteger("max_uses") || 1;

    const durationMs = parseDuration(duration);
    if (!durationMs) {
      return interaction.editReply({
        content: getTranslation(
          client,
          "commands.premium.generate.invalidDuration",
          {
            lng: interaction.locale,
          }
        ),
      });
    }

    try {
      const result = await createPremiumCode(
        interaction.user.id,
        durationMs,
        maxUses
      );

      if (!result.success) {
        const errorMsg = getTranslation(client, "errors.generic", {
          lng: interaction.locale,
        });
        return interaction.editReply({
          content: errorMsg,
        });
      }

      const successMsg = getTranslation(
        client,
        "commands.premium.generate.success",
        {
          code: result.formattedCode,
          duration: result.duration,
          expires: result.code.expiresAt.toLocaleDateString(),
          maxUses: maxUses,
          lng: interaction.locale,
        }
      );

      await interaction.editReply({
        content: successMsg,
      });
    } catch (error) {
      client.errorManager.handleError(error, {
        commandName: "premium-generate",
        userId: interaction.user.id,
        guildId: interaction.guildId,
        channelId: interaction.channelId,
        interactionType: interaction.type,
        duration: duration,
        maxUses: maxUses,
        context: "Premium code generation failed",
        userTag: interaction.user.tag,
        guildName: interaction.guild?.name || "DM",
      });
      // Use editReply since interaction is already deferred in main handler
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
