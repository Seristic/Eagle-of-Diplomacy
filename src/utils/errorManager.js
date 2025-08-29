const chalk = require("chalk");
const figlet = require("figlet");
const { Webhook } = require("discord-webhook-node");
const config = require("../../config.json");

// Common error explanations
const errorExplanations = {
  TypeError: {
    message:
      "TypeError: Occurs when an operation is performed on a value of the wrong type.",
    commonCauses: [
      "Accessing a property/method on undefined/null (e.g., client.commands.has).",
      "Calling a non-function (e.g., treating a variable as a function).",
      "Using an invalid data type (e.g., string instead of number).",
    ],
    fix: "Check if variables are defined before use. Ensure correct data types. Example: if (client.commands) { ... }",
  },
  ReferenceError: {
    message:
      "ReferenceError: Occurs when trying to access a variable that is not defined.",
    commonCauses: [
      "Using a variable not declared (e.g., missing import or typo).",
      "Accessing a variable out of scope.",
    ],
    fix: "Verify variable declarations and imports. Check spelling and scope.",
  },
  MongoError: {
    message: "MongoError: Issues with MongoDB operations.",
    commonCauses: [
      "Invalid MongoDB URI or connection failure.",
      "Duplicate key errors in database.",
    ],
    fix: "Check DATABASE_URL in config.json. Ensure MongoDB is running or Atlas URI is correct.",
  },
  DiscordAPIError: {
    general: {
      message: "DiscordAPIError: Issues with Discord API requests.",
      commonCauses: [
        "Invalid token, client ID, or guild ID.",
        "Missing permissions (e.g., applications.commands scope).",
        "Rate limits exceeded.",
      ],
      fix: "Verify DISCORD_TOKEN, CLIENT_ID, DEV_GUILD_ID in config.json. Re-invite bot with correct permissions.",
    },
    codes: {
      40060: {
        message: "Interaction has already been acknowledged.",
        commonCauses: [
          "Attempting to reply to an interaction that has already been replied to.",
          "Using interaction.reply() after interaction.deferReply() without followUp.",
          "Multiple replies to the same interaction.",
        ],
        fix: "Use interaction.followUp() for additional responses after initial reply, or check interaction.replied before replying.",
      },
      50035: {
        message: "Invalid Form Body.",
        commonCauses: [
          "Invalid data sent in request body (e.g., empty message content).",
          "Incorrect parameter types or values.",
          "Missing required fields in embeds or components.",
        ],
        fix: "Validate all parameters before sending. Ensure message content is not empty. Check embed/component structure.",
      },
      50013: {
        message: "Missing Permissions.",
        commonCauses: [
          "Bot lacks required permissions in the guild/channel.",
          "Attempting to perform action without proper permissions.",
          "Missing scope permissions for slash commands.",
        ],
        fix: "Check bot permissions in server settings. Re-invite bot with required permissions. Verify command scopes.",
      },
      10008: {
        message: "Unknown Message.",
        commonCauses: [
          "Attempting to edit/delete a message that doesn't exist.",
          "Message ID is invalid or from different channel.",
          "Message was already deleted.",
        ],
        fix: "Verify message exists before editing/deleting. Check message and channel IDs. Handle message not found gracefully.",
      },
      50001: {
        message: "Missing Access.",
        commonCauses: [
          "Bot cannot access the resource (DM closed, channel deleted).",
          "Attempting to send message to user who blocked the bot.",
          "Missing access to view channel or guild.",
        ],
        fix: "Check if user/channel/guild is accessible. Handle access denied errors gracefully. Verify bot permissions.",
      },
      10003: {
        message: "Unknown Channel.",
        commonCauses: [
          "Channel ID is invalid or channel was deleted.",
          "Attempting to send message to non-existent channel.",
          "Channel is not accessible to the bot.",
        ],
        fix: "Verify channel exists and bot has access. Check channel ID validity. Handle channel not found errors.",
      },
      50007: {
        message: "Cannot send messages to this user.",
        commonCauses: [
          "User has DMs disabled or blocked the bot.",
          "Attempting to DM user who doesn't allow DMs from bots.",
          "User is not in a mutual guild with the bot.",
        ],
        fix: "Check if user allows DMs from bots. Handle DM failures gracefully. Consider sending message in guild instead.",
      },
      50006: {
        message: "Cannot send an empty message.",
        commonCauses: [
          "Attempting to send message with empty content.",
          "Embed has no content and message content is empty.",
          "File upload without accompanying message.",
        ],
        fix: "Ensure message has content, embed, or file. Validate message before sending.",
      },
      50005: {
        message: "Cannot edit a message authored by another user.",
        commonCauses: [
          "Attempting to edit a message sent by someone else.",
          "Webhook message editing without proper permissions.",
        ],
        fix: "Only edit messages authored by the bot. Use webhooks with proper permissions.",
      },
      10062: {
        message: "Unknown interaction.",
        commonCauses: [
          "Interaction token expired (15 minutes for initial response).",
          "Attempting to respond to already handled interaction.",
          "Interaction ID is invalid.",
        ],
        fix: "Respond to interactions within 15 minutes. Handle interaction timeouts. Check interaction validity.",
      },
    },
  },
};

// Initialize webhook client (if configured)
let webhook = null;
try {
  if (config.WEBHOOK_URL) {
    webhook = new Webhook(config.WEBHOOK_URL);
  }
} catch (error) {
  console.error(
    chalk.red("Failed to initialize webhook client:"),
    error.message
  );
}

class ErrorManager {
  constructor(client) {
    this.client = client;
    this.logger = client.logger;
  }

  handleError(error, context = {}) {
    const { name, message, stack } = error;
    let explanation;

    // Enhanced context information
    const enhancedContext = {
      timestamp: new Date().toISOString(),
      command: context.commandName || "Unknown",
      user: context.userId
        ? `<@${context.userId}> (${context.userId})`
        : "Unknown",
      guild: context.guildId ? `Guild: ${context.guildId}` : "DM",
      channel: context.channelId ? `Channel: ${context.channelId}` : "Unknown",
      interactionType: context.interactionType || "Unknown",
      ...context,
    };

    // Debug: Log the error object to see its structure
    // console.log('Error object:', JSON.stringify(error, Object.getOwnPropertyNames(error)));
    // console.log('Error name:', name);
    // console.log('Error code:', error.code);
    // console.log('Error statusCode:', error.statusCode);
    // console.log('Error httpStatus:', error.httpStatus);

    if (
      name === "DiscordAPIError" &&
      (error.code || error.statusCode || error.httpStatus)
    ) {
      const errorCode = error.code || error.statusCode || error.httpStatus;
      // console.log('DiscordAPIError detected with code:', errorCode);
      // Check for specific DiscordAPIError codes
      const specificExplanation =
        errorExplanations.DiscordAPIError.codes[errorCode];
      if (specificExplanation) {
        // console.log('Using specific explanation for code:', errorCode);
        explanation = specificExplanation;
      } else {
        // console.log('Using general DiscordAPIError explanation');
        explanation = errorExplanations.DiscordAPIError.general;
      }
    } else {
      // console.log('Using general error explanation for:', name);
      explanation = errorExplanations[name] || {
        message: "Unknown error occurred.",
        commonCauses: ["Uncaught or unexpected error."],
        fix: "Check stack trace for details and report to developer.",
      };
    }

    // ASCII banner with enhanced information
    figlet.text("Error!", { font: "Slant" }, (err, data) => {
      if (!err) console.log(chalk.red(data));
      console.log(chalk.red("==========================="));
      console.log(chalk.red(`| Error: ${name}          |`));
      console.log(chalk.red(`| Message: ${message}     |`));
      console.log(chalk.red("==========================="));

      // Enhanced command and context information
      console.log(chalk.cyan("Command Information:"));
      console.log(chalk.cyan(`- Command: ${enhancedContext.command}`));
      console.log(chalk.cyan(`- User: ${enhancedContext.user}`));
      console.log(chalk.cyan(`- Guild: ${enhancedContext.guild}`));
      console.log(chalk.cyan(`- Channel: ${enhancedContext.channel}`));
      console.log(chalk.cyan(`- Time: ${enhancedContext.timestamp}`));
      console.log(chalk.cyan(`- Type: ${enhancedContext.interactionType}`));

      console.log(chalk.yellow("Explanation:"));
      console.log(chalk.yellow(explanation.message));
      console.log(chalk.yellow("Common Causes:"));
      explanation.commonCauses.forEach((cause) =>
        console.log(chalk.yellow(`- ${cause}`))
      );
      console.log(chalk.yellow("Fix:"));
      console.log(chalk.yellow(explanation.fix));

      // Additional context if provided
      if (Object.keys(context).length > 0) {
        console.log(chalk.red("Additional Context:"));
        Object.entries(context).forEach(([key, value]) => {
          if (
            ![
              "commandName",
              "userId",
              "guildId",
              "channelId",
              "interactionType",
            ].includes(key)
          ) {
            console.log(chalk.red(`- ${key}: ${JSON.stringify(value)}`));
          }
        });
      }

      console.log(chalk.red("Stack Trace:"));
      console.log(chalk.red(stack));
      console.log(chalk.red("==========================="));
    });

    // Enhanced logging with more details
    this.logger.error(`[${name}] ${message}`, {
      command: enhancedContext.command,
      user: enhancedContext.user,
      guild: enhancedContext.guild,
      channel: enhancedContext.channel,
      timestamp: enhancedContext.timestamp,
      interactionType: enhancedContext.interactionType,
      stack: stack.split("\n").slice(0, 8).join("\n"), // More stack lines
      ...context,
    });

    if (webhook) {
      const webhookMessage =
        `**🚨 ERROR ALERT**\n` +
        `**Command:** ${enhancedContext.command}\n` +
        `**User:** ${enhancedContext.user}\n` +
        `**Guild:** ${enhancedContext.guild}\n` +
        `**Error:** [${name}] ${message}\n` +
        `**Time:** ${enhancedContext.timestamp}\n` +
        `**Stack:** \`\`\`\n${stack
          .split("\n")
          .slice(0, 6)
          .join("\n")}\n\`\`\``;

      webhook
        .send(webhookMessage)
        .catch((err) => console.error("Webhook send error:", err));
    }
  }
}

module.exports = (client) => new ErrorManager(client);
