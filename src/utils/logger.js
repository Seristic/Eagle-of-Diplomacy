const { createLogger, format, transports } = require("winston");
const DailyRotateFile = require("winston-daily-rotate-file");
const chalk = require("chalk");
const { Webhook } = require("discord-webhook-node");
const config = require("../../config.json");
const path = require("path");

// Initialize webhook client (if configured)
let webhook = null;
try {
  if (config.WEBHOOK_URL) {
    webhook = new Webhook(config.WEBHOOK_URL);
  }
} catch (error) {
  console.error(
    chalk.red("Failed to initialize logger webhook:"),
    error.message
  );
}

// Create Winston logger
const logger = createLogger({
  levels: {
    error: 0,
    warn: 1,
    info: 2,
    debug: 3,
    success: 4,
    custom: 5,
  },
  format: format.combine(
    format.timestamp({ format: "HH:mm:ss" }),
    format.metadata(),
    format.printf(({ timestamp, level, message, metadata }) => {
      const clusterId = metadata.clusterId || "N/A";
      const shardId = metadata.shardId || "N/A";
      const guildId = metadata.guildId || "N/A";
      const userId = metadata.userId || "N/A";
      const logMessage = `[${timestamp}] [Cluster ${clusterId} | Shard ${shardId}] ${level.toUpperCase()}: ${message} (Guild: ${guildId}, User: ${userId})`;
      return logMessage;
    })
  ),
  transports: [
    new transports.Console(),
    new DailyRotateFile({
      filename: "logs/bot-%DATE%.log",
      datePattern: "YYYY-MM-DD",
      maxSize: "20m",
      maxFiles: "14d",
      zippedArchive: true,
    }),
  ],
});

class Logger {
  constructor(client) {
    this.client = client;
    this.clusterId = client.cluster?.id ?? "N/A";
    this.shardId = client.shard?.ids?.[0] ?? "N/A";
  }

  /**
   * A function to retrieve the filename
   * @returns {string}
   */
  get origin() {
    const _ = Error.prepareStackTrace;
    Error.prepareStackTrace = (error, stack) => stack;
    const { stack } = new Error();
    Error.prepareStackTrace = _;
    const callers = stack.map((x) => x.getFileName());
    const firstExternalFilePath = callers.find((x) => {
      return x !== callers[0];
    });
    return firstExternalFilePath
      ? path.basename(firstExternalFilePath)
      : "anonymous";
  }

  #log(level, content, metadata = {}) {
    const enrichedMetadata = {
      ...metadata,
      clusterId: this.clusterId,
      shardId: this.shardId,
      guildId: metadata.guildId || "N/A",
      userId: metadata.userId || "N/A",
    };

    // Log to Winston
    logger.log({ level, message: content, metadata: enrichedMetadata });

    // Send to webhook if configured and it's an error/warn
    if (webhook && (level === "error" || level === "warn")) {
      try {
        webhook.send(
          `[${level.toUpperCase()}] ${content}\n**Cluster**: ${
            this.clusterId
          }\n**Shard**: ${this.shardId}\n**Guild**: ${
            enrichedMetadata.guildId
          }\n**User**: ${enrichedMetadata.userId}`
        );
      } catch (err) {
        console.error("Webhook send error:", err.message);
      }
    }
  }

  error(content, metadata = {}) {
    const output =
      new Date().toLocaleTimeString() +
      `  🛑  [` +
      `${
        this.origin.length > 25
          ? this.origin.substring(0, 17) + "..."
          : this.origin
      }` +
      `] ` +
      " ".repeat(20 - (this.origin.length > 20 ? 20 : this.origin.length)) +
      "| " +
      content;
    if (webhook) {
      webhook.send(`> \`\`\`${output}\`\`\``);
    }
    console.log(chalk.red(output));
    this.#log("error", content, metadata);
  }

  warn(content, metadata = {}) {
    const output =
      new Date().toLocaleTimeString() +
      `  ⚠️   [` +
      `${
        this.origin.length > 25
          ? this.origin.substring(0, 17) + "..."
          : this.origin
      }` +
      `] ` +
      " ".repeat(20 - (this.origin.length > 20 ? 20 : this.origin.length)) +
      "| " +
      content;
    if (webhook) {
      webhook.send(`> \`\`\`${output}\`\`\``);
    }
    console.log(chalk.yellow(output));
    this.#log("warn", content, metadata);
  }

  info(content, metadata = {}) {
    const output =
      new Date().toLocaleTimeString() +
      `  ✉️   [` +
      `${
        this.origin.length > 25
          ? this.origin.substring(0, 17) + "..."
          : this.origin
      }` +
      `] ` +
      " ".repeat(20 - (this.origin.length > 20 ? 20 : this.origin.length)) +
      "| " +
      content;
    if (webhook) {
      webhook.send(`> \`\`\`${output}\`\`\``);
    }
    console.log(chalk.cyan(output));
    this.#log("info", content, metadata);
  }

  success(content, metadata = {}) {
    const output =
      new Date().toLocaleTimeString() +
      `  ✅  [` +
      `${
        this.origin.length > 25
          ? this.origin.substring(0, 17) + "..."
          : this.origin
      }` +
      `] ` +
      " ".repeat(20 - (this.origin.length > 20 ? 20 : this.origin.length)) +
      "| " +
      content;
    if (webhook) {
      webhook.send(`> \`\`\`${output}\`\`\``);
    }
    console.log(chalk.green(output));
    this.#log("success", content, metadata);
  }

  debug(content, metadata = {}) {
    const output =
      new Date().toLocaleTimeString() +
      `  🐛  [` +
      `${
        this.origin.length > 25
          ? this.origin.substring(0, 17) + "..."
          : this.origin
      }` +
      `] ` +
      " ".repeat(20 - (this.origin.length > 20 ? 20 : this.origin.length)) +
      "| " +
      content;
    console.log(chalk.blue(output));
    this.#log("debug", content, metadata);
  }

  custom(content, metadata = {}) {
    const output =
      new Date().toLocaleTimeString() +
      `  🛑  [` +
      `${
        this.origin.length > 20
          ? this.origin.substring(0, 17) + "..."
          : this.origin
      }` +
      `] ` +
      " ".repeat(20 - (this.origin.length > 20 ? 20 : this.origin.length)) +
      "| " +
      content;
    console.log(chalk.magenta(output));
    this.#log("custom", content, metadata);
  }
}

module.exports = (client) => new Logger(client);
