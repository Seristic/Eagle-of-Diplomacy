require("dotenv").config();
const { REST, Routes } = require("discord.js");
const colors = require("colors");
const config = require("../config.json");
const token = config.token;
const clientId = config.clientId;
const readline = require("readline");

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

const warningMsg =
  colors.yellow(`----------------------------------- !!! WARNING !!! -----------------------------------
This script will deploy every slash & context menu command globally.
This process can take up to 1 hour to complete.
Do you want to continue? (y/n): `);

console.clear();
rl.question(warningMsg, async function (name) {
  try {
    if (name.toLowerCase() === "y") {
      await deployCommands();
      console.log(colors.green("Successfully deployed commands globally!"));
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

async function deployCommands() {
  const rest = new REST({ version: 10 }).setToken(token);

  try {
    console.log(colors.cyan("Started refreshing application (/) commands."));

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

    const data = await rest.put(Routes.applicationCommands(clientId), {
      body: commands,
    });

    console.log(
      colors.green(
        `Successfully reloaded ${data.length} application (/) commands.`
      )
    );
  } catch (error) {
    console.error(colors.red(error));
  }
}
