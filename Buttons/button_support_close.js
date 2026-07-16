const { onSupportCloseButton } = require("../Utils/dashboardHandlersShared");

module.exports = {
  customID: "support_close",
  match: (interaction) => interaction?.isButton?.() && interaction.customId === "support_close",
  async execute(interaction, client) {
    await onSupportCloseButton(interaction, client);
  },
};
