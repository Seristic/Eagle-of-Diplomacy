const { SlashCommandBuilder, PermissionFlagsBits } = require("discord.js");
const { REST, Routes } = require("discord.js");
const fs = require("node:fs");
const path = require("node:path");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("reload")
    .setDescription("Reload a specific command (owner only)")
    .setDescriptionLocalization(
      "en-US",
      "Reload a specific command (owner only)"
    )
    .setDescriptionLocalization(
      "pl",
      "Przeładuj konkretną komendę (tylko właściciel)"
    )
    .addStringOption((option) =>
      option
        .setName("command")
        .setDescription("The command to reload")
        .setDescriptionLocalization("en-US", "The command to reload")
        .setDescriptionLocalization("pl", "Komenda do przeładowania")
        .setRequired(true)
        .setAutocomplete(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  category: "dev",
  async execute(interaction, client) {
    const commandName = interaction.options.getString("command");

    if (!commandName) {
      return interaction.editReply({
        content: "Please specify a command to reload.",
      });
    }

    try {
      // Find the command file
      const commandsPath = path.join(__dirname, "../");
      const commandFolders = fs.readdirSync(commandsPath);

      let commandFile = null;
      let commandFolder = null;

      for (const folder of commandFolders) {
        const folderPath = path.join(commandsPath, folder);
        if (fs.statSync(folderPath).isDirectory()) {
          const commandFiles = fs
            .readdirSync(folderPath)
            .filter((file) => file.endsWith(".js"));

          for (const file of commandFiles) {
            if (file.replace(".js", "") === commandName) {
              commandFile = file;
              commandFolder = folder;
              break;
            }
          }
          if (commandFile) break;
        }
      }

      if (!commandFile) {
        return interaction.editReply({
          content: `Command \`${commandName}\` not found.`,
        });
      }

      // Clear the require cache
      const filePath = path.join(commandsPath, commandFolder, commandFile);
      delete require.cache[require.resolve(filePath)];

      // Reload the command
      const newCommand = require(filePath);

      // Update the command in the client
      client.commands.set(newCommand.data.name, newCommand);

      // Refresh the command with Discord
      const rest = new REST({ version: "10" }).setToken(
        client.config.DISCORD_TOKEN
      );

      const commands = [];
      client.commands.forEach((cmd) => {
        commands.push(cmd.data.toJSON());
      });

      await rest.put(
        Routes.applicationGuildCommands(
          client.config.CLIENT_ID,
          client.config.DEV_GUILD_ID
        ),
        { body: commands }
      );

      await interaction.editReply({
        content: `Successfully reloaded command: \`${commandName}\``,
      });
    } catch (error) {
      client.errorManager.handleError(error, {
        context: "Command reload",
      });
      await interaction.editReply({
        content: `Failed to reload command: \`${commandName}\`\nError: ${error.message}`,
      });
    }
  },
  async autocomplete(interaction, client) {
    const focusedValue = interaction.options.getFocused();
    const choices = Array.from(client.commands.keys());

    const filtered = choices.filter((choice) =>
      choice.toLowerCase().includes(focusedValue.toLowerCase())
    );

    await interaction.respond(
      filtered.slice(0, 25).map((choice) => ({
        name: choice,
        value: choice,
      }))
    );
  },
};
