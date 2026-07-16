const { onSupportApplicationDenyButton } = require("../Utils/dashboardHandlersShared");

module.exports = {
  customID: "button_support_application_deny",
  match: (interaction) => interaction?.isButton?.() && interaction.customId === "support_application_deny",
  async execute(interaction, client) {
    await onSupportApplicationDenyButton(interaction, client);
  },
};
