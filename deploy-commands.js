const { REST, Routes } = require("discord.js");
const fs = require("node:fs");
const path = require("node:path");
const config = require("./config.json");
const i18n = require("i18next");
const Backend = require("i18next-fs-backend");
const { connectDB } = require("./src/database/connect");
const Guild = require("./src/database/models/Guild");

(async () => {
  // Connect to database first
  await connectDB();
  console.log("Database connected successfully");

  await i18n.use(Backend).init({
    lng: "en",
    fallbackLng: "en",
    preload: ["en", "pl"],
    ns: ["translation"],
    backend: { loadPath: "./languages/{{lng}}.json" },
  });

  const commands = [];
  const commandsPath = path.join(__dirname, "src/commands");
  const commandFolders = fs.readdirSync(commandsPath);

  for (const folder of commandFolders) {
    const folderPath = path.join(commandsPath, folder);
    const commandFiles = fs
      .readdirSync(folderPath)
      .filter((file) => file.endsWith(".js"));

    for (const file of commandFiles) {
      const filePath = path.join(folderPath, file);
      const command = require(filePath);
      console.log(`Loaded command: ${command.data.name} from ${folder}`);
      commands.push(command.data.toJSON());
    }
  }

  const rest = new REST({ version: "10" }).setToken(config.DISCORD_TOKEN);

  try {
    const guild = (await Guild.findOne({ guildId: config.DEV_GUILD_ID })) || {
      language: "en",
    };
    const localizedCommands = commands.map((command) => {
      const description = i18n.t(`commands.${command.name}.description`, {
        lng: guild.language,
      });
      return {
        ...command,
        description,
      };
    });

    await rest.put(
      Routes.applicationGuildCommands(config.CLIENT_ID, config.DEV_GUILD_ID),
      { body: localizedCommands }
    );
    console.log(
      `Success! Reloaded ${localizedCommands.length} commands in dev guild ${config.DEV_GUILD_ID} with language ${guild.language}`
    );
  } catch (error) {
    console.error("Error registering commands:", error);
  }
})();
