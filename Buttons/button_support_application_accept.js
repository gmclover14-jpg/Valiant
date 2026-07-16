const { onSupportApplicationAcceptButton } = require("../Utils/dashboardHandlersShared");

module.exports = {
  customID: "button_support_application_accept",
  match: (interaction) => interaction?.isButton?.() && interaction.customId === "support_application_accept",
  async execute(interaction, client) {
    await onSupportApplicationAcceptButton(interaction, client);
  },
};
