const { onCloseReasonModal } = require("../Utils/dashboardHandlersShared");

module.exports = {
  customID: "modal_close_reason_modal",
  match: (interaction) => interaction?.isModalSubmit?.() && interaction.customId === "close_reason_modal",
  async execute(interaction, client) {
    await onCloseReasonModal(interaction, client);
  },
};
