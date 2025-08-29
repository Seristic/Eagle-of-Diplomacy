const { Client, Collection } = require("discord.js");

class CustomClient extends Client {
  constructor(options) {
    super(options);
    this.commands = new Collection();
    this.slashCommands = new Collection();
    this.config = require("../config.json");
    this.logger = require("./utils/logger");
    this.colours = require("./utils/colours.json");
  }
}

module.exports = CustomClient;
