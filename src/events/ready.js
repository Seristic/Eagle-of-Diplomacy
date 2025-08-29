const figlet = require("figlet");
const chalk = require("chalk");

module.exports = {
  name: "clientReady", // Updated to avoid deprecation warning
  once: true,
  execute(client) {
    const botTag = client.user?.tag || "Unknown";
    const clusterId = client.cluster?.id || "N/A";
    const shardIds = client.shard?.ids?.join(", ") || "N/A";

    client.logger.info(`Bot logged in as ${botTag}`);
    figlet.text("Bot Ready!", { font: "Slant" }, (err, data) => {
      if (!err) console.log(chalk.green(data));
      console.log(chalk.green("==========================="));
      console.log(chalk.green(`| Logged in as ${botTag} |`));
      console.log(chalk.green(`| Clusters: ${clusterId}  |`));
      console.log(chalk.green(`| Shards: ${shardIds} |`));
      console.log(chalk.green("==========================="));
    });
  },
};
