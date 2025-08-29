const { SlashCommandBuilder, PermissionFlagsBits } = require("discord.js");
const { getPremiumGuilds } = require("../../utils/premiumManager");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("premium-list-server")
    .setDescription("List all premium servers (admin only)")
    .setDescriptionLocalization(
      "en-US",
      "List all premium servers (admin only)"
    )
    .setDescriptionLocalization(
      "pl",
      "Wyświetl wszystkie serwery premium (tylko admin)"
    )
    .setDefaultMemberPermissions(0), // No default permissions - owner only
  category: "admin",
  async execute(interaction) {
    const { client, user } = interaction;

    // Check if user is bot owner
    if (user.id !== client.config.BOT_OWNER_ID) {
      return interaction.editReply({
        content:
          "You do not have permission to use this command. Only the bot owner can execute this command.",
      });
    }

    try {
      const servers = await getPremiumGuilds();

      if (servers.length === 0) {
        return interaction.editReply({
          content: client.i18n.t("commands.premium.listserver.noServers", {
            lng: interaction.locale,
          }),
        });
      }

      let response = client.i18n.t("commands.premium.listserver.header", {
        lng: interaction.locale,
      });

      // Limit to first 10 servers to avoid message length issues
      const serversToShow = servers.slice(0, 10);
      serversToShow.forEach((server) => {
        response += client.i18n.t("commands.premium.listserver.serverItem", {
          guildId: server.guildId,
          expiration: server.premiumExpiration.toLocaleDateString(),
          timeRemaining: server.timeRemaining,
          lng: interaction.locale,
        });
      });

      // Add note if there are more servers
      if (servers.length > 10) {
        response += `\n**... and ${servers.length - 10} more servers**`;
      }

      await interaction.editReply({
        content: response,
      });
    } catch (error) {
      client.errorManager.handleError(error, {
        context: "Premium list-server command",
      });

      // Use editReply since we already deferred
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
