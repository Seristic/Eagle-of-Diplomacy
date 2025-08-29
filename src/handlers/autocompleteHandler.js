module.exports.handleAutocomplete = async (interaction, client) => {
  const command = client.commands.get(interaction.commandName);
  if (!command || !command.autocomplete) return;
  try {
    await command.autocomplete(interaction);
  } catch (error) {
    console.error(error);
    await interaction.reply({
      content: "There was an error while executing the autocomplete!",
      flags: 64, // ephemeral flag
    });
  }
};
