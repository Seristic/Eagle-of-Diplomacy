const { REST, Routes } = require("discord.js");
const fs = require("node:fs");
const path = require("node:path");
const config = require("./config.json");

const commands = [];
const commandsPath = path.join(__dirname, "src", "commands");
const commandFolders = fs.readdirSync(commandsPath);

for (const folder of commandFolders) {
  const folderPath = path.join(commandsPath, folder);
  if (fs.statSync(folderPath).isDirectory()) {
    const commandFiles = fs
      .readdirSync(folderPath)
      .filter((file) => file.endsWith(".js"));

    for (const file of commandFiles) {
      const filePath = path.join(folderPath, file);
      const command = require(filePath);
      if (command.data) {
        commands.push(command.data.toJSON());
        console.log(`Loaded command: ${command.data.name}`);
      }
    }
  }
}

const rest = new REST({ version: "10" }).setToken(config.DISCORD_TOKEN);

(async () => {
  try {
    console.log(
      `Started refreshing ${commands.length} application (/) commands.`
    );

    const data = await rest.put(
      Routes.applicationGuildCommands(config.CLIENT_ID, config.DEV_GUILD_ID),
      { body: commands }
    );

    console.log(
      `Successfully reloaded ${data.length} application (/) commands.`
    );
    console.log(
      "Commands refreshed! The 'Command premium-generate not found' issue should now be resolved."
    );
  } catch (error) {
    console.error("Error refreshing commands:", error);
  }
})();
