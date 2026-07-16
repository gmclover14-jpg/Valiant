const { onApplicationAcceptButton } = require("../Utils/dashboardHandlersShared");

module.exports = {
  customID: "button_application_accept",
  match: (interaction) => interaction?.isButton?.() && interaction.customId === "application_accept",
  async execute(interaction, client) {
    await onApplicationAcceptButton(interaction, client);
  },
};
