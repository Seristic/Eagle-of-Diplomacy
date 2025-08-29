const { ClusterClient, getInfo } = require("discord-hybrid-sharding");
const { GatewayIntentBits, Partials } = require("discord.js");
const CustomClient = require("./src/client");
const { connectDB } = require("./src/database/connect");
const eventHandler = require("./src/handlers/eventHandler");
const config = require("./config.json");
const chokidar = require("chokidar");
const path = require("node:path");
const figlet = require("figlet");
const chalk = require("chalk");
const AsciiTable = require("ascii-table");
const fs = require("node:fs");

// Check if sharding is enabled
const USE_SHARDING = process.env.USE_SHARDING === "true";

let clientOptions = {
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.DirectMessages,
  ],
  partials: [Partials.Message, Partials.Channel, Partials.Reaction],
};

// Only add shard options if sharding is enabled
if (USE_SHARDING) {
  clientOptions.shards = getInfo().SHARD_LIST;
  clientOptions.shardCount = getInfo().TOTAL_SHARDS;
}

const client = new CustomClient(clientOptions);

// Only create cluster client if sharding is enabled
if (USE_SHARDING) {
  client.cluster = new ClusterClient(client);
}

// Initialize logger and error manager
console.log(chalk.cyan("Initializing client..."));
figlet.text("Starting Bot!", { font: "Slant" }, (err, data) => {
  if (!err) console.log(chalk.cyan(data));
  console.log(chalk.cyan("==========================="));
  console.log(chalk.cyan("| Initializing Discord bot |"));
  console.log(chalk.cyan("==========================="));
});

client.logger = require("./src/utils/logger")(client);
client.errorManager = require("./src/utils/errorManager")(client);
client.logger.info("Logger and Error Manager initialized");

// Catch unhandled errors
client.on("error", (error) =>
  client.errorManager.handleError(error, { context: "Client error event" })
);
process.on("unhandledRejection", (error) =>
  client.errorManager.handleError(error, {
    context: "Unhandled promise rejection",
  })
);
process.on("uncaughtException", (error) =>
  client.errorManager.handleError(error, { context: "Uncaught exception" })
);

// Graceful shutdown handlers for development
process.on("SIGTERM", async () => {
  client.logger.info("Received SIGTERM, shutting down gracefully...");
  try {
    await client.destroy();
    client.logger.info("Client destroyed successfully");
    process.exit(0);
  } catch (error) {
    client.errorManager.handleError(error, { context: "Graceful shutdown" });
    process.exit(1);
  }
});

process.on("SIGINT", async () => {
  client.logger.info("Received SIGINT, shutting down gracefully...");
  try {
    await client.destroy();
    client.logger.info("Client destroyed successfully");
    process.exit(0);
  } catch (error) {
    client.errorManager.handleError(error, { context: "Graceful shutdown" });
    process.exit(1);
  }
});

// Connect to MongoDB
client.logger.info("Connecting to MongoDB...");
connectDB()
  .then(() => {
    console.log("MongoDB connected");
    client.logger.info("MongoDB connection successful");
    figlet.text("Database Ready!", { font: "Slant" }, (err, data) => {
      if (!err) console.log(chalk.green(data));
      console.log(chalk.green("==========================="));
      console.log(chalk.green("| MongoDB connected       |"));
      console.log(chalk.green("==========================="));
    });
  })
  .catch((error) => {
    client.errorManager.handleError(error, { context: "MongoDB connection" });
  });

// Load events
client.logger.info("Loading event handlers...");
eventHandler(client);
client.logger.info("Event handlers loaded");

// Multi-language setup
client.logger.info("Initializing i18next for multi-language support...");
const i18n = require("i18next");
const Backend = require("i18next-fs-backend");

// Ensure language files exist
const languagesDir = path.join(__dirname, "languages");
const languages = ["en", "pl"];
languages.forEach((lang) => {
  const filePath = path.join(languagesDir, `${lang}.json`);
  if (!fs.existsSync(filePath)) {
    if (!fs.existsSync(languagesDir)) {
      fs.mkdirSync(languagesDir);
    }
    fs.writeFileSync(filePath, JSON.stringify({ translation: {} }, null, 2));
    client.logger.info(`Created ${lang}.json language file`);
  }
});

// Initialize i18n as a Promise
const initializeI18n = () => {
  return new Promise((resolve, reject) => {
    i18n.use(Backend).init(
      {
        lng: "en",
        fallbackLng: "en",
        preload: languages,
        backend: { loadPath: "./languages/{{lng}}.json" },
        debug: false, // Disable debug mode
        saveMissing: true,
        saveMissingTo: "en", // Save missing keys to English
        interpolation: {
          escapeValue: false, // Not needed for most cases
        },
        react: {
          useSuspense: false,
        },
        keySeparator: ".", // Use dot as key separator
        nsSeparator: ":", // Use colon as namespace separator
      },
      (err) => {
        if (err) {
          client.errorManager.handleError(
            err || new Error("i18next initialization failed"),
            { context: "i18next initialization" }
          );
          reject(err);
          return;
        }
        client.logger.info("i18next initialized successfully");
        client.logger.info(`Available languages: ${languages.join(", ")}`);
        client.logger.info(`Current language: ${i18n.language}`);

        // Test translation loading
        const testKey = i18n.t("commands.premium.generate.success", {
          lng: "en",
        });
        client.logger.info(`Test translation: ${testKey}`);

        figlet.text("Language Ready!", { font: "Slant" }, (err, data) => {
          if (!err) console.log(chalk.green(data));
          console.log(chalk.green("==========================="));
          console.log(chalk.green("| Multi-language loaded   |"));
          console.log(chalk.green("==========================="));
        });
        resolve();
      }
    );
  });
};

client.i18n = i18n;

// Initialize i18n and then load commands
initializeI18n().then(() => {
  // Load slash commands
  client.logger.info("Loading slash commands...");
  const slashHandler = require("./src/handlers/slashHandler");
  slashHandler(client).then(() => {
    client.logger.info("Slash commands loaded");
    const table = new AsciiTable("Commands Loaded")
      .setHeading("Category", "Command Name", "Status")
      .setAlign(0, AsciiTable.LEFT)
      .setAlign(1, AsciiTable.LEFT)
      .setAlign(2, AsciiTable.LEFT);
    client.commandLoadStatuses.forEach(({ category, name, status }) => {
      table.addRow(category, name, status);
    });
    console.log(chalk.green(table.toString()));
    console.log(chalk.green("==========================="));
    console.log(chalk.green(`| Loaded ${client.commands.size} commands |`));
    console.log(chalk.green("==========================="));
  });
});

// Auto-reload watcher (dev mode only)
if (config.DEV_GUILD_ID && config.AUTO_RELOAD_ENABLED) {
  client.logger.info("Starting auto-reload watcher for all source files...");

  // Initialize memory monitor
  const MemoryMonitor = require("./src/utils/memoryMonitor");
  const memoryMonitor = new MemoryMonitor(client, {
    warningThreshold: 350,
    criticalThreshold: 450,
    checkInterval: 120000, // 2 minutes (reduced from 20 seconds)
  });
  memoryMonitor.start();

  // Initialize performance monitor
  const PerformanceMonitor = require("./src/utils/performanceMonitor");
  client.performanceMonitor = new PerformanceMonitor(client, {
    updateInterval: 300000, // 5 minutes
    enabled: true,
  });
  client.performanceMonitor.start();

  const watcher = chokidar.watch("./src/**/*.{js,json}", {
    persistent: true,
    ignoreInitial: true,
    ignored: ["**/node_modules/**", "**/logs/**", "**/*.log"],
    ignorePermissionErrors: true,
    awaitWriteFinish: {
      stabilityThreshold: 200,
      pollInterval: 100,
    },
    usePolling: false,
    interval: 300,
    binaryInterval: 600,
    alwaysStat: false,
    depth: 8,
    maxDepth: 12,
  });

  // Add memory management
  let changeQueue = [];
  let isProcessingChange = false;
  let restartCount = 0;
  const maxRestartsPerMinute = 5;
  let restartTimestamps = [];

  const processFileChange = async (filePath) => {
    if (isProcessingChange) {
      changeQueue.push(filePath);
      return;
    }

    // Rate limiting for restarts
    const now = Date.now();
    restartTimestamps = restartTimestamps.filter((ts) => now - ts < 60000); // Keep last minute

    if (restartTimestamps.length >= maxRestartsPerMinute) {
      client.logger.warn("Too many restarts in the last minute, skipping...");
      return;
    }

    restartTimestamps.push(now);
    isProcessingChange = true;

    const relativePath = path.relative(__dirname, filePath);
    const fileName = path.basename(filePath);

    client.logger.info(`File changed: ${relativePath}, restarting bot...`);

    figlet.text("Auto-Reload!", { font: "Slant" }, (err, data) => {
      if (!err) console.log(chalk.magenta(data));
      console.log(chalk.magenta("==========================="));
      console.log(chalk.magenta(`| File: ${fileName} |`));
      console.log(chalk.magenta(`| Restarting bot...      |`));
      console.log(chalk.magenta("==========================="));
    });

    // Gracefully shutdown before restart
    try {
      client.logger.info("Shutting down gracefully...");
      await client.destroy();
      client.logger.info("Client destroyed, waiting before restart...");

      // Small delay to prevent rapid restart loops
      await new Promise((resolve) => setTimeout(resolve, 1500));

      // Clear all module caches to ensure clean reload
      Object.keys(require.cache).forEach((key) => {
        if (key.includes("/src/") || key.includes("\\src\\")) {
          delete require.cache[key];
        }
      });

      // Force garbage collection if available
      if (global.gc) {
        global.gc();
        client.logger.info("Forced garbage collection");
      }

      client.logger.info("Restarting process...");
      // Exit with code 0 to indicate successful restart
      process.exit(0);
    } catch (error) {
      client.errorManager.handleError(error, {
        context: "Auto-reload shutdown",
      });
      process.exit(1);
    } finally {
      isProcessingChange = false;

      // Process queued changes
      if (changeQueue.length > 0) {
        const nextFile = changeQueue.shift();
        setTimeout(() => processFileChange(nextFile), 200);
      }
    }
  };

  watcher.on("change", processFileChange);
  watcher.on("add", processFileChange);
  watcher.on("unlink", processFileChange);

  // Handle watcher errors
  watcher.on("error", (error) => {
    client.errorManager.handleError(error, {
      context: "File watcher error",
    });
  });

  // Cleanup monitors on exit
  process.on("exit", () => {
    memoryMonitor.stop();
    if (client.performanceMonitor) {
      client.performanceMonitor.stop();
    }
  });
} else if (config.AUTO_RELOAD_ENABLED) {
  client.logger.warn(
    "Auto-reload enabled but no DEV_GUILD_ID set. Auto-reload will not work without DEV_GUILD_ID."
  );
}

// Login to Discord
client.logger.info("Logging in to Discord...");
client.login(config.DISCORD_TOKEN).catch((error) => {
  client.errorManager.handleError(error, { context: "Discord login" });
});
