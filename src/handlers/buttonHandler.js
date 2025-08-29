module.exports.handleButton = async (interaction, client) => {
  const button = client.buttons.get(interaction.customId);
  if (!button) return;
  try {
    await button.execute(interaction, client);
  } catch (error) {
    console.error(error);
    await interaction.reply({
      content: "There was an error while executing this button!",
      flags: 64, // ephemeral flag
    });
  }
};
