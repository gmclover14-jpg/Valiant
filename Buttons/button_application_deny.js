const { onApplicationDenyButton } = require("../Utils/dashboardHandlersShared");

module.exports = {
  customID: "button_application_deny",
  match: (interaction) => interaction?.isButton?.() && interaction.customId === "application_deny",
  async execute(interaction, client) {
    await onApplicationDenyButton(interaction, client);
  },
};
