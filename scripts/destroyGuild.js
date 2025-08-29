require("dotenv").config();
const { REST, Routes } = require("discord.js");
const colors = require("colors");
const config = require("../config.json");
const token = config.token;
const clientId = config.clientId;
const devGuilds = config.devGuilds;
const readline = require("readline");
const rest = new REST({ version: 10 }).setToken(token);

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

const warningMsg =
  colors.yellow(`----------------------------------- !!! WARNING !!! -----------------------------------
This script will delete every guild slash & context menu command of your discord bot.
Do you want to continue? (y/n): `);

console.clear();
rl.question(warningMsg, async function (name) {
  try {
    if (name.toLowerCase() === "y") {
      if (Array.isArray(devGuilds)) {
        for (const devGuild of devGuilds) {
          await deleteCommands(devGuild.id);
          console.log(
            colors.green(`Successfully deleted commands from ${devGuild.name}!`)
          );
        }
      } else {
        console.log(colors.red("devGuilds must be an array."));
      }
      process.exit(0);
    } else {
      console.log(colors.red("Deletion cancelled."));
      process.exit(0);
    }
  } catch (error) {
    console.log(colors.red(error?.stack ? error?.stack : error));
    process.exit(1);
  }
});

async function deleteCommands(guildId) {
  try {
    console.log(
      colors.cyan(
        `Started deleting application (/) commands for guild ${guildId}.`
      )
    );

    const data = await rest.put(
      Routes.applicationGuildCommands(clientId, guildId),
      {
        body: [],
      }
    );

    console.log(
      colors.green(
        `Successfully deleted all application (/) commands for guild ${guildId}.`
      )
    );
  } catch (error) {
    console.error(colors.red(error));
  }
}
