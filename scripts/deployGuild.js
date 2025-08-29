require("dotenv").config();
const { REST, Routes } = require("discord.js");
const colors = require("colors");
const config = require("../config.json");
const token = config.token;
const clientId = config.clientId;
const devGuilds = config.devGuilds;
const readline = require("readline");

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

const warningMsg =
  colors.yellow(`----------------------------------- !!! WARNING !!! -----------------------------------
This script will deploy every slash & context menu command to dev guilds.
Do you want to continue? (y/n): `);

console.clear();
rl.question(warningMsg, async function (name) {
  try {
    if (name.toLowerCase() === "y") {
      if (Array.isArray(devGuilds)) {
        for (const devGuild of devGuilds) {
          await deployCommands(devGuild.id);
          console.log(
            colors.green(`Successfully deployed commands to ${devGuild.name}!`)
          );
        }
      } else {
        console.log(colors.red("devGuilds must be an array."));
      }
      process.exit(0);
    } else {
      console.log(colors.red("Deployment cancelled."));
      process.exit(0);
    }
  } catch (error) {
    console.log(colors.red(error?.stack ? error?.stack : error));
    process.exit(1);
  }
});

async function deployCommands(guildId) {
  const rest = new REST({ version: 10 }).setToken(token);

  try {
    console.log(
      colors.cyan(
        `Started refreshing application (/) commands for guild ${guildId}.`
      )
    );

    const commands = [];
    const commandFiles = require("fs")
      .readdirSync("./src/commands")
      .filter((file) => file.endsWith(".js"));

    for (const file of commandFiles) {
      const command = require(`../src/commands/${file}`);
      if (command.data && command.execute) {
        commands.push(command.data.toJSON());
        console.log(colors.blue(`Loaded command: ${command.data.name}`));
      }
    }

    const data = await rest.put(
      Routes.applicationGuildCommands(clientId, guildId),
      {
        body: commands,
      }
    );

    console.log(
      colors.green(
        `Successfully reloaded ${data.length} application (/) commands for guild ${guildId}.`
      )
    );
  } catch (error) {
    console.error(colors.red(error));
  }
}
