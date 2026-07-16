const { onHelpButton } = require("../Utils/dashboardHandlersShared");

module.exports = {
  customID: "button_help_button",
  match: (interaction) => interaction?.isButton?.() && interaction.customId === "help_button",
  async execute(interaction, client) {
    await onHelpButton(interaction, client);
  },
};
