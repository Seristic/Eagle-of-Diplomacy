const {
  SlashCommandBuilder,
  EmbedBuilder,
  PermissionFlagsBits,
} = require("discord.js");
const os = require("os");
const { performance } = require("perf_hooks");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("performance")
    .setDescription("Display bot performance metrics")
    .setDescriptionLocalization("en-US", "Display bot performance metrics")
    .setDescriptionLocalization("pl", "Wyświetl metryki wydajności bota")
    .addStringOption((option) =>
      option
        .setName("display")
        .setDescription("How to display the performance metrics")
        .setDescriptionLocalization(
          "en-US",
          "How to display the performance metrics"
        )
        .setDescriptionLocalization("pl", "Jak wyświetlić metryki wydajności")
        .setRequired(false)
        .addChoices(
          { name: "Embed", value: "embed" },
          { name: "Detailed", value: "detailed" },
          { name: "Pin Message", value: "pin" },
          { name: "Update Pinned", value: "update" },
          { name: "Export JSON", value: "export" }
        )
    )
    .addChannelOption((option) =>
      option
        .setName("channel")
        .setDescription(
          "Channel to send/update performance monitor (for pin/update modes)"
        )
        .setDescriptionLocalization(
          "en-US",
          "Channel to send/update performance monitor (for pin/update modes)"
        )
        .setDescriptionLocalization(
          "pl",
          "Kanał do wysłania/aktualizacji monitora wydajności (dla trybów pin/update)"
        )
        .setRequired(false)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  category: "admin",

  async execute(interaction, client) {
    const displayMode = interaction.options.getString("display") || "embed";
    const targetChannel =
      interaction.options.getChannel("channel") || interaction.channel;

    // Get comprehensive performance metrics from the performance monitor
    const metrics = await client.performanceMonitor.getPerformanceMetrics();

    if (displayMode === "embed") {
      // Create and send embed
      const embed = this.createPerformanceEmbed(metrics, client);
      await interaction.editReply({ embeds: [embed] });
    } else if (displayMode === "detailed") {
      // Create detailed performance report
      const detailedEmbed = this.createDetailedEmbed(metrics, client);
      await interaction.editReply({ embeds: [detailedEmbed] });
    } else if (displayMode === "export") {
      // Export metrics as JSON
      const jsonData = JSON.stringify(metrics, null, 2);
      const buffer = Buffer.from(jsonData, "utf8");

      await interaction.editReply({
        content: "📊 **Performance Metrics Export**",
        files: [
          {
            attachment: buffer,
            name: `performance-metrics-${
              new Date().toISOString().split("T")[0]
            }.json`,
          },
        ],
      });
    } else if (displayMode === "pin") {
      // Send and pin the message
      const embed = this.createPerformanceEmbed(metrics, client);
      const message = await targetChannel.send({ embeds: [embed] });
      await message.pin();

      await interaction.editReply({
        content: `✅ Performance monitor pinned in ${targetChannel}!`,
      });
    } else if (displayMode === "update") {
      // Find and update existing pinned performance message
      const pinnedMessages = await targetChannel.messages.fetchPinned();
      const performanceMessage = pinnedMessages.find(
        (msg) =>
          msg.author.id === client.user.id &&
          msg.embeds.length > 0 &&
          msg.embeds[0].title?.includes("Performance Monitor")
      );

      if (performanceMessage) {
        const embed = this.createPerformanceEmbed(metrics, client);
        await performanceMessage.edit({ embeds: [embed] });
        await interaction.editReply({
          content: `✅ Performance monitor updated in ${targetChannel}!`,
        });
      } else {
        await interaction.editReply({
          content: `❌ No performance monitor found in ${targetChannel}. Use \`/performance display:pin\` to create one first.`,
        });
      }
    }
  },

  createPerformanceEmbed(metrics, client) {
    const embed = new EmbedBuilder()
      .setTitle("🚀 Performance Monitor")
      .setColor("#00ff00")
      .setTimestamp()
      .setFooter({
        text: `Cluster ${metrics.discord.clusterId} • Last updated`,
        iconURL: client.user.displayAvatarURL(),
      });

    // System Information
    const systemUptime = this.formatUptime(metrics.system.uptime);
    const memoryUsage = (
      (metrics.system.usedMemory / metrics.system.totalMemory) *
      100
    ).toFixed(1);

    embed.addFields({
      name: "🖥️ System",
      value: [
        `**OS:** ${metrics.system.platform} ${metrics.system.arch}`,
        `**CPU:** ${metrics.system.cpuCount} cores`,
        `**Load:** ${metrics.system.loadAverage[0].toFixed(2)} (1m)`,
        `**Memory:** ${this.formatBytes(
          metrics.system.usedMemory
        )} / ${this.formatBytes(metrics.system.totalMemory)} (${memoryUsage}%)`,
        `**Uptime:** ${systemUptime}`,
      ].join("\n"),
      inline: true,
    });

    // Process Information
    const processUptime = this.formatUptime(metrics.process.uptime);
    const heapUsed = metrics.process.memoryUsage.heapUsed;
    const heapTotal = metrics.process.memoryUsage.heapTotal;
    const heapUsage = ((heapUsed / heapTotal) * 100).toFixed(1);

    embed.addFields({
      name: "⚙️ Process",
      value: [
        `**Node.js:** ${metrics.process.nodeVersion}`,
        `**PID:** ${metrics.process.pid}`,
        `**Heap:** ${this.formatBytes(heapUsed)} / ${this.formatBytes(
          heapTotal
        )} (${heapUsage}%)`,
        `**RSS:** ${this.formatBytes(metrics.process.memoryUsage.rss)}`,
        `**Uptime:** ${processUptime}`,
      ].join("\n"),
      inline: true,
    });

    // Discord Information
    embed.addFields({
      name: "🤖 Discord",
      value: [
        `**Ping:** ${metrics.discord.ping}ms`,
        `**Servers:** ${metrics.discord.serverCount.toLocaleString()}`,
        `**Users:** ${metrics.discord.userCount.toLocaleString()}`,
        `**Channels:** ${metrics.discord.channelCount.toLocaleString()}`,
        `**Commands:** ${metrics.discord.commandCount}`,
        `**Shards:** ${metrics.discord.shardCount}`,
      ].join("\n"),
      inline: true,
    });

    // Database Information
    embed.addFields({
      name: "🗄️ Database",
      value: [
        `**Status:** ${metrics.database.status}`,
        `**Name:** ${metrics.database.name}`,
        `**Response:** ${metrics.responseTime.toFixed(2)}ms`,
      ].join("\n"),
      inline: true,
    });

    // Performance Status
    const statusEmoji = this.getPerformanceStatus(metrics);
    embed.addFields({
      name: "📊 Status",
      value: `${statusEmoji} ${this.getStatusDescription(metrics)}`,
      inline: false,
    });

    return embed;
  },

  formatUptime(seconds) {
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);

    if (days > 0) {
      return `${days}d ${hours}h ${minutes}m`;
    } else if (hours > 0) {
      return `${hours}h ${minutes}m`;
    } else {
      return `${minutes}m`;
    }
  },

  formatBytes(bytes) {
    const sizes = ["B", "KB", "MB", "GB"];
    if (bytes === 0) return "0 B";
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${sizes[i]}`;
  },

  getPerformanceStatus(metrics) {
    const ping = metrics.discord.ping;
    const memoryUsage =
      (metrics.system.usedMemory / metrics.system.totalMemory) * 100;
    const responseTime = metrics.responseTime;

    if (ping > 500 || memoryUsage > 90 || responseTime > 1000) {
      return "🔴"; // Critical
    } else if (ping > 200 || memoryUsage > 75 || responseTime > 500) {
      return "🟡"; // Warning
    } else {
      return "🟢"; // Good
    }
  },

  getStatusDescription(metrics) {
    const status = this.getPerformanceStatus(metrics);
    switch (status) {
      case "🔴":
        return "Critical - High latency or memory usage detected";
      case "🟡":
        return "Warning - Moderate performance issues";
      case "🟢":
        return "Good - All systems operating normally";
      default:
        return "Unknown status";
    }
  },

  /**
   * Create detailed performance embed
   */
  createDetailedEmbed(metrics, client) {
    const embed = new EmbedBuilder()
      .setTitle("🔍 Detailed Performance Analysis")
      .setColor(this.getStatusColor(metrics))
      .setTimestamp()
      .setFooter({
        text: `Detailed Report • ${new Date().toLocaleString()}`,
        iconURL: client.user.displayAvatarURL(),
      });

    // System Details
    embed.addFields({
      name: "🖥️ System Details",
      value: [
        `**Hostname:** ${metrics.system.hostname || "Unknown"}`,
        `**Platform:** ${metrics.system.platform} ${metrics.system.arch}`,
        `**CPU Cores:** ${metrics.system.cpuCount}`,
        `**CPU Usage:** ${metrics.system.cpuUsage?.toFixed(1) || "N/A"}%`,
        `**Load Average:** ${metrics.system.loadAverage
          .map((l) => l.toFixed(2))
          .join(", ")}`,
        `**Total Memory:** ${this.formatBytes(metrics.system.totalMemory)}`,
        `**Free Memory:** ${this.formatBytes(metrics.system.freeMemory)}`,
        `**System Uptime:** ${this.formatUptime(metrics.system.uptime)}`,
      ].join("\n"),
      inline: false,
    });

    // Network Information
    if (metrics.system.networkInterfaces?.length > 0) {
      embed.addFields({
        name: "🌐 Network Interfaces",
        value:
          metrics.system.networkInterfaces.slice(0, 5).join("\n") ||
          "No active interfaces",
        inline: true,
      });
    }

    // Process Details
    embed.addFields({
      name: "⚙️ Process Details",
      value: [
        `**Node.js Version:** ${metrics.process.nodeVersion}`,
        `**Process ID:** ${metrics.process.pid}`,
        `**Process Uptime:** ${this.formatUptime(metrics.process.uptime)}`,
        `**Heap Used:** ${this.formatBytes(
          metrics.process.memoryUsage.heapUsed
        )}`,
        `**Heap Total:** ${this.formatBytes(
          metrics.process.memoryUsage.heapTotal
        )}`,
        `**External Memory:** ${this.formatBytes(
          metrics.process.memoryUsage.external
        )}`,
        `**Array Buffers:** ${this.formatBytes(
          metrics.process.memoryUsage.arrayBuffers
        )}`,
        `**Event Loop Lag:** ${
          metrics.process.eventLoopLag?.toFixed(2) || "N/A"
        }ms`,
      ].join("\n"),
      inline: false,
    });

    // Discord Details
    embed.addFields({
      name: "🤖 Discord Details",
      value: [
        `**WebSocket Ping:** ${metrics.discord.ping}ms`,
        `**WebSocket Status:** ${
          metrics.discord.websocketStatus === 0 ? "Connected" : "Disconnected"
        }`,
        `**Ready Timestamp:** ${
          metrics.discord.readyTimestamp
            ? new Date(metrics.discord.readyTimestamp).toLocaleString()
            : "N/A"
        }`,
        `**Total Servers:** ${metrics.discord.serverCount.toLocaleString()}`,
        `**Total Users:** ${metrics.discord.userCount.toLocaleString()}`,
        `**Total Channels:** ${metrics.discord.channelCount.toLocaleString()}`,
        `**Loaded Commands:** ${metrics.discord.commandCount}`,
        `**Shard Count:** ${metrics.discord.shardCount}`,
      ].join("\n"),
      inline: false,
    });

    // Database Details
    embed.addFields({
      name: "🗄️ Database Details",
      value: [
        `**Connection Status:** ${metrics.database.status}`,
        `**Database Name:** ${metrics.database.name}`,
        `**Host:** ${metrics.database.host}`,
        `**Port:** ${metrics.database.port}`,
        `**Ready State:** ${metrics.database.readyState || "Unknown"}`,
        `**Response Time:** ${metrics.responseTime.toFixed(2)}ms`,
      ].join("\n"),
      inline: false,
    });

    // Performance Metrics
    embed.addFields({
      name: "📊 Performance Metrics",
      value: [
        `**Recent Errors:** ${metrics.performance.errors.recentErrors}`,
        `**Error Rate:** ${metrics.performance.errors.errorRate}`,
        `**GC Count:** ${metrics.performance.gcStats.gcCount}`,
        `**Total Commands:** ${metrics.discord.commandStats.totalCommands}`,
        `**Timestamp:** ${new Date(metrics.timestamp).toLocaleString()}`,
      ].join("\n"),
      inline: false,
    });

    return embed;
  },

  /**
   * Get status color based on performance
   */
  getStatusColor(metrics) {
    const ping = metrics.discord.ping;
    const memoryUsage =
      (metrics.system.usedMemory / metrics.system.totalMemory) * 100;
    const responseTime = metrics.responseTime;

    if (ping > 500 || memoryUsage > 90 || responseTime > 1000) {
      return "#ff0000"; // Red - Critical
    } else if (ping > 200 || memoryUsage > 75 || responseTime > 500) {
      return "#ffff00"; // Yellow - Warning
    } else {
      return "#00ff00"; // Green - Good
    }
  },
};
