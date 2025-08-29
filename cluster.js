const { ClusterManager } = require("discord-hybrid-sharding");
const config = require("./config");

// Temporary: Use single shard to avoid rate limits during testing
const USE_SHARDING = process.env.USE_SHARDING === "true";

if (USE_SHARDING) {
  // Use sharding
  const manager = new ClusterManager(`${__dirname}/bot.js`, {
    totalShards: "auto",
    shardsPerCluster: 2,
    mode: "process",
    token: config.DISCORD_TOKEN,
  });

  manager.on("clusterCreate", (cluster) =>
    console.log(`Cluster ${cluster.id} launched`)
  );

  manager.on("error", (error) => {
    if (error.message.includes("429")) {
      console.log("Rate limit detected. Waiting before retry...");
      setTimeout(() => {
        console.log("Retrying cluster spawn...");
        manager.spawn({ timeout: -1 });
      }, 60000);
    } else {
      console.error("Cluster Manager Error:", error);
    }
  });

  // Handle graceful shutdown
  process.on("SIGTERM", () => {
    console.log("Received SIGTERM, shutting down clusters...");
    manager
      .broadcastEval(() => {
        process.exit(0);
      })
      .then(() => {
        process.exit(0);
      })
      .catch(() => {
        process.exit(0);
      });
  });

  process.on("SIGINT", () => {
    console.log("Received SIGINT, shutting down clusters...");
    manager
      .broadcastEval(() => {
        process.exit(0);
      })
      .then(() => {
        process.exit(0);
      })
      .catch(() => {
        process.exit(0);
      });
  });

  const spawnWithRetry = (retries = 3) => {
    manager.spawn({ timeout: -1 }).catch((error) => {
      if (error.message.includes("429") && retries > 0) {
        console.log(
          `Rate limit detected. Retrying in 60 seconds... (${retries} retries left)`
        );
        setTimeout(() => spawnWithRetry(retries - 1), 60000);
      } else {
        console.error("Failed to spawn clusters:", error);
        process.exit(1);
      }
    });
  };

  spawnWithRetry();
} else {
  // Run without sharding for testing
  console.log("Running without sharding (USE_SHARDING=false)");
  require("./bot.js");
}
