const { onNoApplicationSupportButton } = require("../Utils/dashboardHandlersShared");

module.exports = {
  customID: "button_no_application_support",
  match: (interaction) => interaction?.isButton?.() && interaction.customId === "no_application_support",
  async execute(interaction, client) {
    await onNoApplicationSupportButton(interaction, client);
  },
};
