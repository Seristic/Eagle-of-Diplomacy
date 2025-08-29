const { SlashCommandBuilder } = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("eval")
    .setDescription("Execute JavaScript code (owner only)") // Fallback
    .setDescriptionLocalization("en-US", "Execute JavaScript code (owner only)")
    .setDescriptionLocalization(
      "pl",
      "Wykonaj kod JavaScript (tylko właściciel)"
    )
    .addStringOption((option) =>
      option
        .setName("code")
        .setDescription("The code to execute")
        .setDescriptionLocalization("en-US", "The code to execute")
        .setDescriptionLocalization("pl", "Kod do wykonania")
        .setRequired(true)
    ),
  category: "dev",
  async execute(interaction) {
    const { client, user } = interaction;
    const code = interaction.options.getString("code");

    if (user.id !== client.config.BOT_OWNER_ID) {
      return interaction.reply({
        content: client.i18n.t("errors.noPermission", {
          lng: interaction.locale,
        }),
        flags: 64, // Ephemeral flag
      });
    }

    try {
      let result = eval(code);
      if (typeof result !== "string") {
        result = require("util").inspect(result);
      }
      await interaction.reply({
        content: client.i18n.t("commands.eval.success", {
          result,
          lng: interaction.locale,
        }),
      });
    } catch (error) {
      await interaction.reply({
        content: client.i18n.t("commands.eval.error", {
          error: error.message,
          lng: interaction.locale,
        }),
        flags: 64, // Ephemeral flag
      });
    }
  },
};
