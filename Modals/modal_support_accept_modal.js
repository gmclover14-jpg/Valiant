const { onSupportAcceptModal } = require("../Utils/dashboardHandlersShared");

module.exports = {
  customID: "modal_support_accept_modal",
  match: (interaction) => interaction?.isModalSubmit?.() && interaction.customId === "support_accept_modal",
  async execute(interaction, client) {
    await onSupportAcceptModal(interaction, client);
  },
};
