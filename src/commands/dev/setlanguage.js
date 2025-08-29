const { SlashCommandBuilder, PermissionFlagsBits } = require("discord.js");
const { REST, Routes } = require("discord.js");
const Guild = require("../../database/models/Guild");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("setlanguage")
    .setDescription("Set the language for guild commands (admin only)")
    .setDescriptionLocalization(
      "en-US",
      "Set the language for guild commands (admin only)"
    )
    .setDescriptionLocalization(
      "pl",
      "Ustaw język dla poleceń serwera (tylko administrator)"
    )
    .addStringOption((option) =>
      option
        .setName("language")
        .setDescription("The language to set (en, pl)")
        .setDescriptionLocalization("en-US", "The language to set (en, pl)")
        .setDescriptionLocalization("pl", "Język do ustawienia (en, pl)")
        .setRequired(true)
        .addChoices(
          { name: "English", value: "en" },
          { name: "Polish", value: "pl" }
        )
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  category: "admin",
  async execute(interaction) {
    const { client, guild, options } = interaction;
    const language = options.getString("language");

    if (!["en", "pl"].includes(language)) {
      return interaction.editReply({
        content: client.i18n.t("errors.invalidInput", {
          lng: interaction.locale,
        }),
      });
    }

    try {
      await Guild.findOneAndUpdate(
        { guildId: guild.id },
        { language },
        { upsert: true, new: true }
      );

      // Re-register commands with new language
      const rest = new REST({ version: "10" }).setToken(
        client.config.DISCORD_TOKEN
      );
      const commands = Array.from(client.commands.values()).map((cmd) => {
        const description = client.i18n.t(
          `commands.${cmd.data.name}.description`,
          { lng: language }
        );
        return {
          ...cmd.data.toJSON(),
          description,
        };
      });

      await rest.put(
        Routes.applicationGuildCommands(client.config.CLIENT_ID, guild.id),
        { body: commands }
      );
      await interaction.editReply({
        content: client.i18n.t("general.languageChanged", {
          language,
          lng: interaction.locale,
        }),
      });
    } catch (error) {
      client.errorManager.handleError(error, {
        context: "Set language command",
      });
      // Use editReply since interaction is already deferred in main handler
      try {
        await interaction.editReply({
          content: client.i18n.t("errors.generic", { lng: interaction.locale }),
        });
      } catch (editError) {
        client.logger.error(
          "Failed to send error editReply:",
          editError.message
        );
      }
    }
  },
};
