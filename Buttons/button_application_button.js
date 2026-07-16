const { onApplicationButton } = require("../Utils/dashboardHandlersShared");

module.exports = {
  customID: "button_application_button",
  match: (interaction) => interaction?.isButton?.() && interaction.customId === "application_button",
  async execute(interaction, client) {
    await onApplicationButton(interaction, client);
  },
};
