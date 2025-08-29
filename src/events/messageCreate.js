module.exports = {
  name: "messageCreate",
  execute: (message, client) => {
    if (message.channel.type === "DM") {
      client.logger.info(`DM from ${message.author.tag}: ${message.content}`, {
        userId: message.author.id,
      });
      require("../handlers/dmHandler").handleDm(message, client);
    }
  },
};
