module.exports = {
  name: "interactionCreate",
  async execute(interaction, client) {
    if (!interaction.isCommand()) return;

    // Defer the reply immediately to prevent timeout
    try {
      await interaction.deferReply({ ephemeral: true });
    } catch (deferError) {
      // If defer fails, the interaction might already be handled or expired
      const errorMessage = deferError?.message || "Unknown defer error";
      client.logger.error(`Failed to defer interaction: ${errorMessage}`, {
        guildId: interaction.guildId,
        userId: interaction.user.id,
        commandName: interaction.commandName,
        error: deferError,
      });
      return;
    }

    // Ensure client.commands exists
    if (!client.commands) {
      client.logger.error("client.commands is undefined", {
        guildId: interaction.guildId,
        userId: interaction.user.id,
      });
      return interaction.editReply({
        content: "Error: Commands not loaded.",
      });
    }

    const command = client.commands.get(interaction.commandName);

    if (!command) {
      client.logger.warn(`Command ${interaction.commandName} not found`, {
        guildId: interaction.guildId,
        userId: interaction.user.id,
      });
      return interaction.editReply({
        content: `Command ${interaction.commandName} not found.`,
      });
    }

    try {
      await command.execute(interaction, client);
    } catch (error) {
      client.logger.error(
        `Error executing ${interaction.commandName}: ${error.message}`,
        {
          guildId: interaction.guildId,
          userId: interaction.user.id,
        }
      );

      // Enhanced error handling with detailed context
      client.errorManager.handleError(error, {
        commandName: interaction.commandName,
        userId: interaction.user.id,
        guildId: interaction.guildId,
        channelId: interaction.channelId,
        interactionType: interaction.type,
        commandOptions: interaction.options?.data || [],
        userTag: interaction.user.tag,
        guildName: interaction.guild?.name || "DM",
        timestamp: new Date().toISOString(),
        context: "Command execution failed",
      });

      // Use editReply since we already deferred
      try {
        await interaction.editReply({
          content: "Error executing command.",
        });
      } catch (editError) {
        client.logger.error(
          "Failed to send editReply error message:",
          editError.message
        );
      }
    }
  },
};
