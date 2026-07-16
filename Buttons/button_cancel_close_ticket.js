const { onCancelCloseTicketButton } = require("../Utils/dashboardHandlersShared");

module.exports = {
  customID: "button_cancel_close_ticket",
  match: (interaction) => interaction?.isButton?.() && interaction.customId === "cancel_close_ticket",
  async execute(interaction, client) {
    await onCancelCloseTicketButton(interaction, client);
  },
};
