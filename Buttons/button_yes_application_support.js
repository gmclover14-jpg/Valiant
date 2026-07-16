const { onYesApplicationSupportButton } = require("../Utils/dashboardHandlersShared");

module.exports = {
  customID: "button_yes_application_support",
  match: (interaction) => interaction?.isButton?.() && interaction.customId === "yes_application_support",
  async execute(interaction, client) {
    await onYesApplicationSupportButton(interaction, client);
  },
};
