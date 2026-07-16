const { onHelpReasonModal } = require("../Utils/dashboardHandlersShared");

module.exports = {
  customID: "modal_help_reason_modal",
  match: (interaction) => interaction?.isModalSubmit?.() && interaction.customId === "help_reason_modal",
  async execute(interaction, client) {
    await onHelpReasonModal(interaction, client);
  },
};
