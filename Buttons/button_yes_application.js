const { onYesApplicationButton } = require("../Utils/dashboardHandlersShared");

module.exports = {
  customID: "button_yes_application",
  match: (interaction) => interaction?.isButton?.() && interaction.customId === "yes_application",
  async execute(interaction, client) {
    await onYesApplicationButton(interaction, client);
  },
};
