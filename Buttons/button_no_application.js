const { onNoApplicationButton } = require("../Utils/dashboardHandlersShared");

module.exports = {
  customID: "button_no_application",
  match: (interaction) => interaction?.isButton?.() && interaction.customId === "no_application",
  async execute(interaction, client) {
    await onNoApplicationButton(interaction, client);
  },
};
