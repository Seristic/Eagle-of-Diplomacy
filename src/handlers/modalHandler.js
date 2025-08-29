module.exports.handleModal = async (interaction, client) => {
  const modal = client.modals.get(interaction.customId);
  if (!modal) {
    client.logger.warn(`[⚠️] Modal ${interaction.customId} not found.`, {
      guildId: interaction.guildId,
      userId: interaction.user.id,
    });
    return;
  }
  try {
    client.logger.info(`[ℹ️] Modal ${interaction.customId} triggered.`, {
      guildId: interaction.guildId,
      userId: interaction.user.id,
    });
  } catch (error) {
    client.logger.error(
      `[❌] Error occurred while handling modal ${interaction.customId}: ${error}`,
      {
        guildId: interaction.guildId,
        userId: interaction.user.id,
      }
    );
  }

  await modal.execute(interaction, client);
};
