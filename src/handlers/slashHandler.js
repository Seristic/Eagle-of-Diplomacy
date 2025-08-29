const { REST, Routes } = require("discord.js");
const fs = require("node:fs");
const path = require("node:path");
const AsciiTable = require("ascii-table");
const chalk = require("chalk");
const Guild = require("../database/models/Guild");

module.exports = async (client) => {
  client.commands = new Map();
  client.commandLoadStatuses = [];
  const commandsPath = path.join(__dirname, "../commands");
  const rest = new REST({ version: "10" }).setToken(
    client.config.DISCORD_TOKEN
  );

  const loadCommands = async () => {
    client.logger.info(`Scanning commands directory: ${commandsPath}`);
    const commandFolders = fs.readdirSync(commandsPath);

    const commands = [];
    for (const folder of commandFolders) {
      client.logger.info(`Processing folder: ${folder}`);
      const folderPath = path.join(commandsPath, folder);
      const commandFiles = fs
        .readdirSync(folderPath)
        .filter((file) => file.endsWith(".js"));

      for (const file of commandFiles) {
        client.logger.info(`Loading command file: ${file}`);
        const filePath = path.join(folderPath, file);
        try {
          const command = require(filePath);
          command.category = folder;

          // Use default English description for loading
          let description;
          try {
            description = client.i18n.t(
              `commands.${command.data.name}.description`,
              { lng: "en" }
            );
            // Fallback to the command's default description if translation fails
            if (
              !description ||
              description === `commands.${command.data.name}.description`
            ) {
              description =
                command.data.description || `${command.data.name} command`;
            }
          } catch (translationError) {
            // Fallback to default description if translation completely fails
            description =
              command.data.description || `${command.data.name} command`;
            client.logger.warn(
              `Translation failed for ${command.data.name}, using fallback: ${description}`
            );
          }
          command.data.setDescription(description);

          client.commands.set(command.data.name, command);
          commands.push(command.data.toJSON());
          client.commandLoadStatuses.push({
            category: folder,
            name: command.data.name,
            status: "Success",
          });
          client.logger.info(
            `Successfully loaded command: ${command.data.name} from ${folder}`
          );
        } catch (error) {
          client.logger.error(`Failed to load command: ${file}`, {
            error: error.message,
            stack: error.stack,
          });
          client.commandLoadStatuses.push({
            category: folder,
            name: file.replace(".js", ""),
            status: "Failed",
          });
        }
      }
    }

    client.logger.info(`Completed loading ${client.commands.size} commands`);

    // Register commands for dev guild with guild-specific language
    try {
      const guild = (await Guild.findOne({
        guildId: client.config.DEV_GUILD_ID,
      })) || { language: "en" };
      const localizedCommands = commands.map((command) => {
        const cmd = client.commands.get(command.name);
        let description;
        try {
          description = client.i18n.t(`commands.${command.name}.description`, {
            lng: guild.language,
          });
          // Fallback to English if translation fails
          if (
            !description ||
            description === `commands.${command.name}.description`
          ) {
            description = client.i18n.t(
              `commands.${command.name}.description`,
              { lng: "en" }
            );
          }
          // Final fallback to command's default description
          if (
            !description ||
            description === `commands.${command.name}.description`
          ) {
            description = command.description || `${command.name} command`;
          }
        } catch (translationError) {
          description = command.description || `${command.name} command`;
          client.logger.warn(
            `Translation failed for ${command.name}, using fallback: ${description}`
          );
        }
        return {
          ...command,
          description,
        };
      });

      await rest.put(
        Routes.applicationGuildCommands(
          client.config.CLIENT_ID,
          client.config.DEV_GUILD_ID
        ),
        { body: localizedCommands }
      );
      client.logger.info(
        `Success! Reloaded ${localizedCommands.length} commands in dev guild ${client.config.DEV_GUILD_ID} with language ${guild.language}`
      );
    } catch (error) {
      client.errorManager.handleError(error, {
        context: "Command registration",
      });
    }
  };

  await loadCommands();
};
