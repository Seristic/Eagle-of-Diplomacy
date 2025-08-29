const { EmbedBuilder } = require("discord.js");
const os = require("os");
const { performance } = require("perf_hooks");

/**
 * Performance Monitor Utility
 * Manages automatic updates of performance monitoring messages
 */
class PerformanceMonitor {
  constructor(client, options = {}) {
    this.client = client;
    this.options = {
      updateInterval: options.updateInterval || 300000, // 5 minutes
      enabled: options.enabled !== false,
      ...options,
    };

    this.activeMonitors = new Map(); // channelId -> messageId
    this.updateInterval = null;
  }

  /**
   * Start the performance monitor
   */
  start() {
    if (!this.options.enabled) return;

    this.client.logger.info("Starting performance monitor...");
    this.updateInterval = setInterval(
      () => this.updateAllMonitors(),
      this.options.updateInterval
    );
  }

  /**
   * Stop the performance monitor
   */
  stop() {
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
      this.updateInterval = null;
      this.client.logger.info("Performance monitor stopped");
    }
  }

  /**
   * Add a performance monitor to a channel
   */
  async addMonitor(channelId, messageId) {
    try {
      const channel = await this.client.channels.fetch(channelId);
      if (!channel) return false;

      this.activeMonitors.set(channelId, messageId);
      this.client.logger.info(
        `Added performance monitor to channel ${channelId}`
      );
      return true;
    } catch (error) {
      this.client.logger.error(
        `Failed to add performance monitor: ${error.message}`
      );
      return false;
    }
  }

  /**
   * Remove a performance monitor from a channel
   */
  removeMonitor(channelId) {
    const removed = this.activeMonitors.delete(channelId);
    if (removed) {
      this.client.logger.info(
        `Removed performance monitor from channel ${channelId}`
      );
    }
    return removed;
  }

  /**
   * Update all active performance monitors
   */
  async updateAllMonitors() {
    if (this.activeMonitors.size === 0) return;

    this.client.logger.debug(
      `Updating ${this.activeMonitors.size} performance monitors...`
    );

    for (const [channelId, messageId] of this.activeMonitors) {
      try {
        await this.updateMonitor(channelId, messageId);
      } catch (error) {
        this.client.logger.error(
          `Failed to update monitor in channel ${channelId}: ${error.message}`
        );
        // Remove failed monitors
        this.activeMonitors.delete(channelId);
      }
    }
  }

  /**
   * Update a specific performance monitor
   */
  async updateMonitor(channelId, messageId) {
    const channel = await this.client.channels.fetch(channelId);
    if (!channel) return;

    const message = await channel.messages.fetch(messageId);
    if (!message) return;

    const metrics = await this.getPerformanceMetrics();
    const embed = this.createPerformanceEmbed(metrics);

    await message.edit({ embeds: [embed] });
  }

  /**
   * Get comprehensive performance metrics
   */
  async getPerformanceMetrics() {
    const startTime = performance.now();

    // System metrics
    const systemMetrics = {
      uptime: os.uptime(),
      platform: os.platform(),
      arch: os.arch(),
      cpuCount: os.cpus().length,
      loadAverage: os.loadavg(),
      totalMemory: os.totalmem(),
      freeMemory: os.freemem(),
      usedMemory: os.totalmem() - os.freemem(),
      hostname: os.hostname(),
    };

    // CPU usage calculation
    const cpuUsage = await this.getCpuUsage();
    systemMetrics.cpuUsage = cpuUsage;

    // Network interfaces
    const networkInterfaces = os.networkInterfaces();
    const networkStats = this.getNetworkStats(networkInterfaces);
    systemMetrics.networkInterfaces = networkStats.activeInterfaces;
    systemMetrics.networkStats = networkStats.stats;

    // Disk usage (if available)
    const diskStats = await this.getDiskStats();
    systemMetrics.diskStats = diskStats;

    // Process metrics
    const processMetrics = {
      pid: process.pid,
      nodeVersion: process.version,
      memoryUsage: process.memoryUsage(),
      uptime: process.uptime(),
      eventLoopLag: await this.measureEventLoopLag(),
    };

    // Discord metrics
    const discordMetrics = {
      ping: this.client.ws.ping,
      serverCount: this.client.guilds.cache.size,
      userCount: this.client.guilds.cache.reduce(
        (acc, guild) => acc + guild.memberCount,
        0
      ),
      channelCount: this.client.channels.cache.size,
      commandCount: this.client.commands?.size || 0,
      shardCount: this.client.shard ? this.client.shard.count : 1,
      clusterId: this.client.cluster?.id || "N/A",
      websocketStatus: this.client.ws.status,
      readyTimestamp: this.client.readyTimestamp,
    };

    // Command usage statistics
    const commandStats = this.getCommandUsageStats();
    discordMetrics.commandStats = commandStats;

    // Database metrics
    let dbMetrics = { status: "Unknown" };
    try {
      const mongoose = require("mongoose");
      dbMetrics = {
        status:
          mongoose.connection.readyState === 1 ? "Connected" : "Disconnected",
        name: mongoose.connection.name || "Unknown",
        readyState: mongoose.connection.readyState,
        host: mongoose.connection.host || "Unknown",
        port: mongoose.connection.port || "Unknown",
      };
    } catch (error) {
      dbMetrics.status = "Not Available";
    }

    // Error tracking
    const errorStats = this.getErrorStats();
    const performanceStats = {
      errors: errorStats,
      gcStats: this.getGcStats(),
    };

    const endTime = performance.now();
    const responseTime = endTime - startTime;

    return {
      system: systemMetrics,
      process: processMetrics,
      discord: discordMetrics,
      database: dbMetrics,
      performance: performanceStats,
      responseTime,
      timestamp: Date.now(),
    };
  }

  /**
   * Create performance embed
   */
  createPerformanceEmbed(metrics) {
    const embed = new EmbedBuilder()
      .setTitle("🚀 Live Performance Monitor")
      .setColor(this.getStatusColor(metrics))
      .setTimestamp()
      .setFooter({
        text: `Cluster ${metrics.discord.clusterId} • Auto-updated`,
        iconURL: this.client.user.displayAvatarURL(),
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
        `**CPU:** ${metrics.system.cpuCount} cores (${
          metrics.system.cpuUsage?.toFixed(1) || "N/A"
        }%)`,
        `**Load:** ${metrics.system.loadAverage[0].toFixed(2)} (1m)`,
        `**Memory:** ${this.formatBytes(
          metrics.system.usedMemory
        )} / ${this.formatBytes(metrics.system.totalMemory)} (${memoryUsage}%)`,
        `**Uptime:** ${systemUptime}`,
        `**Network:** ${
          metrics.system.networkInterfaces?.length || 0
        } interfaces`,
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
        `**Event Loop:** ${
          metrics.process.eventLoopLag?.toFixed(2) || "N/A"
        }ms`,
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
        `**WebSocket:** ${
          metrics.discord.websocketStatus === 0 ? "Connected" : "Disconnected"
        }`,
      ].join("\n"),
      inline: true,
    });

    // Database Information
    embed.addFields({
      name: "🗄️ Database",
      value: [
        `**Status:** ${metrics.database.status}`,
        `**Name:** ${metrics.database.name}`,
        `**Host:** ${metrics.database.host}`,
        `**Response:** ${metrics.responseTime.toFixed(2)}ms`,
      ].join("\n"),
      inline: true,
    });

    // Performance & Errors
    embed.addFields({
      name: "📊 Performance",
      value: [
        `**Errors:** ${metrics.performance.errors.recentErrors} recent`,
        `**GC Stats:** ${metrics.performance.gcStats.gcCount}`,
        `**Commands Used:** ${metrics.discord.commandStats.totalCommands}`,
      ].join("\n"),
      inline: true,
    });

    // Performance Status
    const statusEmoji = this.getPerformanceStatus(metrics);
    embed.addFields({
      name: "� Status",
      value: `${statusEmoji} ${this.getStatusDescription(metrics)}`,
      inline: false,
    });

    return embed;
  }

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
  }

  /**
   * Get performance status emoji
   */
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
  }

  /**
   * Get status description
   */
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
  }

  /**
   * Format uptime duration
   */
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
  }

  /**
   * Format bytes to human readable format
   */
  formatBytes(bytes) {
    const sizes = ["B", "KB", "MB", "GB"];
    if (bytes === 0) return "0 B";
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${sizes[i]}`;
  }

  /**
   * Get CPU usage percentage
   */
  async getCpuUsage() {
    return new Promise((resolve) => {
      const startUsage = process.cpuUsage();
      setTimeout(() => {
        const endUsage = process.cpuUsage(startUsage);
        const totalUsage = (endUsage.user + endUsage.system) / 1000000; // Convert to seconds
        const percentage = (totalUsage / 1) * 100; // 1 second measurement
        resolve(Math.min(percentage, 100));
      }, 1000);
    });
  }

  /**
   * Get network interface statistics
   */
  getNetworkStats(networkInterfaces) {
    const stats = { activeInterfaces: 0, totalInterfaces: 0 };
    const interfaces = [];

    for (const [name, addresses] of Object.entries(networkInterfaces)) {
      stats.totalInterfaces++;
      const ipv4 = addresses.find(
        (addr) => addr.family === "IPv4" && !addr.internal
      );
      if (ipv4) {
        stats.activeInterfaces++;
        interfaces.push(`${name}: ${ipv4.address}`);
      }
    }

    return { stats, activeInterfaces: interfaces };
  }

  /**
   * Get disk usage statistics
   */
  async getDiskStats() {
    try {
      // This is a simplified disk check - in production you'd want more detailed stats
      const fs = require("fs").promises;
      const path = require("path");

      // Check current directory disk usage
      const stats = await fs.stat(".");
      const diskUsage = {
        available: "N/A",
        total: "N/A",
        used: "N/A",
        percentage: "N/A",
      };

      return diskUsage;
    } catch (error) {
      return { error: "Unable to read disk stats" };
    }
  }

  /**
   * Measure event loop lag
   */
  measureEventLoopLag() {
    const start = process.hrtime.bigint();
    return new Promise((resolve) => {
      setImmediate(() => {
        const end = process.hrtime.bigint();
        const lag = Number(end - start) / 1000000; // Convert to milliseconds
        resolve(lag);
      });
    });
  }

  /**
   * Get command usage statistics
   */
  getCommandUsageStats() {
    // This would require tracking command usage in your bot
    // For now, return basic stats
    return {
      totalCommands: this.client.commands?.size || 0,
      mostUsed: "N/A", // Would need usage tracking
      lastUsed: "N/A",
    };
  }

  /**
   * Get error statistics
   */
  getErrorStats() {
    // This would require error tracking in your bot
    return {
      recentErrors: 0,
      lastError: null,
      errorRate: "Low",
    };
  }

  /**
   * Get garbage collection statistics
   */
  getGcStats() {
    // This would require v8 module for detailed GC stats
    return {
      lastGc: "N/A",
      gcCount: "N/A",
      totalGcTime: "N/A",
    };
  }

  /**
   * Get all active monitors
   */
  getActiveMonitors() {
    return Array.from(this.activeMonitors.entries());
  }

  /**
   * Get monitor count
   */
  getMonitorCount() {
    return this.activeMonitors.size;
  }
}

module.exports = PerformanceMonitor;
