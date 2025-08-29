const { SlashCommandBuilder, PermissionFlagsBits } = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("monitor")
    .setDescription("Manage performance monitoring in channels")
    .setDescriptionLocalization(
      "en-US",
      "Manage performance monitoring in channels"
    )
    .setDescriptionLocalization(
      "pl",
      "Zarządzaj monitorowaniem wydajności w kanałach"
    )
    .addStringOption((option) =>
      option
        .setName("action")
        .setDescription("What action to perform")
        .setDescriptionLocalization("en-US", "What action to perform")
        .setDescriptionLocalization("pl", "Jaką akcję wykonać")
        .setRequired(true)
        .addChoices(
          { name: "Start", value: "start" },
          { name: "Stop", value: "stop" },
          { name: "List", value: "list" },
          { name: "Status", value: "status" },
          { name: "Set Interval", value: "interval" }
        )
    )
    .addChannelOption((option) =>
      option
        .setName("channel")
        .setDescription("Channel to monitor (required for start action)")
        .setDescriptionLocalization(
          "en-US",
          "Channel to monitor (required for start action)"
        )
        .setDescriptionLocalization(
          "pl",
          "Kanał do monitorowania (wymagany dla akcji start)"
        )
        .setRequired(false)
    )
    .addIntegerOption((option) =>
      option
        .setName("interval")
        .setDescription("Update interval in minutes (for interval action)")
        .setDescriptionLocalization(
          "en-US",
          "Update interval in minutes (for interval action)"
        )
        .setDescriptionLocalization(
          "pl",
          "Interwał aktualizacji w minutach (dla akcji interval)"
        )
        .setRequired(false)
        .setMinValue(1)
        .setMaxValue(60)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  category: "admin",

  async execute(interaction, client) {
    const action = interaction.options.getString("action");
    const channel = interaction.options.getChannel("channel");
    const interval = interaction.options.getInteger("interval");

    if (!client.performanceMonitor) {
      return interaction.editReply({
        content: "❌ Performance monitor is not initialized.",
      });
    }

    switch (action) {
      case "start":
        await this.handleStart(interaction, client, channel);
        break;
      case "stop":
        await this.handleStop(interaction, client, channel);
        break;
      case "list":
        await this.handleList(interaction, client);
        break;
      case "status":
        await this.handleStatus(interaction, client);
        break;
      case "interval":
        await this.handleInterval(interaction, client, interval);
        break;
    }
  },

  async handleStart(interaction, client, channel) {
    if (!channel) {
      return interaction.editReply({
        content: "❌ Please specify a channel to start monitoring in.",
      });
    }

    // Check if channel is already being monitored
    const activeMonitors = client.performanceMonitor.getActiveMonitors();
    const existingMonitor = activeMonitors.find(
      ([channelId]) => channelId === channel.id
    );

    if (existingMonitor) {
      return interaction.editReply({
        content: `⚠️ This channel is already being monitored. Use \`/monitor action:stop\` to stop monitoring first.`,
      });
    }

    try {
      // Create initial performance embed
      const metrics = await client.performanceMonitor.getPerformanceMetrics();
      const embed = client.performanceMonitor.createPerformanceEmbed(metrics);

      // Send and pin the message
      const message = await channel.send({
        content: "📊 **Live Performance Monitor** - Updates every 5 minutes",
        embeds: [embed],
      });

      await message.pin();

      // Add to active monitors
      const success = await client.performanceMonitor.addMonitor(
        channel.id,
        message.id
      );

      if (success) {
        await interaction.editReply({
          content: `✅ Performance monitoring started in ${channel}! The monitor will update every 5 minutes.`,
        });
      } else {
        await interaction.editReply({
          content: "❌ Failed to start performance monitoring.",
        });
      }
    } catch (error) {
      client.logger.error(
        `Failed to start performance monitor: ${error.message}`
      );
      await interaction.editReply({
        content:
          "❌ Failed to start performance monitoring. Check bot permissions.",
      });
    }
  },

  async handleStop(interaction, client, channel) {
    const activeMonitors = client.performanceMonitor.getActiveMonitors();

    if (activeMonitors.length === 0) {
      return interaction.editReply({
        content: "❌ No active performance monitors found.",
      });
    }

    if (channel) {
      // Stop monitoring specific channel
      const monitor = activeMonitors.find(
        ([channelId]) => channelId === channel.id
      );

      if (!monitor) {
        return interaction.editReply({
          content: `❌ No performance monitor found in ${channel}.`,
        });
      }

      try {
        const [channelId, messageId] = monitor;

        // Try to unpin and delete the message
        const targetChannel = await client.channels.fetch(channelId);
        const message = await targetChannel.messages.fetch(messageId);

        await message.unpin();
        await message.delete();

        // Remove from active monitors
        client.performanceMonitor.removeMonitor(channelId);

        await interaction.editReply({
          content: `✅ Performance monitoring stopped in ${channel}.`,
        });
      } catch (error) {
        client.logger.error(
          `Failed to stop performance monitor: ${error.message}`
        );
        // Still remove from active monitors even if message deletion fails
        client.performanceMonitor.removeMonitor(channel.id);
        await interaction.editReply({
          content: `✅ Performance monitoring removed from tracking for ${channel}, but message may still exist.`,
        });
      }
    } else {
      // Stop all monitors
      let stoppedCount = 0;

      for (const [channelId, messageId] of activeMonitors) {
        try {
          const targetChannel = await client.channels.fetch(channelId);
          const message = await targetChannel.messages.fetch(messageId);

          await message.unpin();
          await message.delete();
          client.performanceMonitor.removeMonitor(channelId);
          stoppedCount++;
        } catch (error) {
          client.logger.error(
            `Failed to stop monitor in channel ${channelId}: ${error.message}`
          );
          client.performanceMonitor.removeMonitor(channelId);
          stoppedCount++;
        }
      }

      await interaction.editReply({
        content: `✅ Stopped ${stoppedCount} performance monitor(s).`,
      });
    }
  },

  async handleList(interaction, client) {
    const activeMonitors = client.performanceMonitor.getActiveMonitors();

    if (activeMonitors.length === 0) {
      return interaction.editReply({
        content: "📊 **Active Performance Monitors:**\n\nNo active monitors.",
      });
    }

    let monitorList = "📊 **Active Performance Monitors:**\n\n";

    for (const [channelId, messageId] of activeMonitors) {
      try {
        const channel = await client.channels.fetch(channelId);
        monitorList += `• ${channel.name} (${channelId})\n`;
      } catch (error) {
        monitorList += `• Unknown Channel (${channelId})\n`;
      }
    }

    monitorList += `\n**Total:** ${activeMonitors.length} monitor(s)`;
    monitorList += "\n**Update Interval:** Every 5 minutes";

    await interaction.editReply({
      content: monitorList,
    });
  },

  async handleStatus(interaction, client) {
    const monitorCount = client.performanceMonitor.getMonitorCount();
    const isEnabled = client.performanceMonitor.options.enabled;

    let statusMessage = "📊 **Performance Monitor Status**\n\n";
    statusMessage += `**Status:** ${
      isEnabled ? "🟢 Enabled" : "🔴 Disabled"
    }\n`;
    statusMessage += `**Active Monitors:** ${monitorCount}\n`;
    statusMessage += `**Update Interval:** 5 minutes\n`;
    statusMessage += `**Memory Monitor:** 🟢 Active\n\n`;

    if (monitorCount > 0) {
      statusMessage += "**Active Channels:**\n";
      const activeMonitors = client.performanceMonitor.getActiveMonitors();

      for (const [channelId] of activeMonitors) {
        try {
          const channel = await client.channels.fetch(channelId);
          statusMessage += `• ${channel.name}\n`;
        } catch (error) {
          statusMessage += `• Unknown Channel (${channelId})\n`;
        }
      }
    }

    await interaction.editReply({
      content: statusMessage,
    });
  },

  async handleInterval(interaction, client, interval) {
    if (!interval) {
      return interaction.editReply({
        content: "❌ Please specify an interval in minutes (1-60).",
      });
    }

    const newIntervalMs = interval * 60 * 1000; // Convert minutes to milliseconds

    // Update the performance monitor's update interval
    client.performanceMonitor.options.updateInterval = newIntervalMs;

    // Restart the update interval
    client.performanceMonitor.stop();
    client.performanceMonitor.start();

    await interaction.editReply({
      content: `✅ Performance monitor update interval set to ${interval} minute(s). All active monitors will now update at this new interval.`,
    });
  },
};
