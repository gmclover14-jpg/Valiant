const { onConfirmCloseTicketButton } = require("../Utils/dashboardHandlersShared");

module.exports = {
  customID: "button_confirm_close_ticket",
  match: (interaction) => interaction?.isButton?.() && interaction.customId === "confirm_close_ticket",
  async execute(interaction, client) {
    await onConfirmCloseTicketButton(interaction, client);
  },
};
