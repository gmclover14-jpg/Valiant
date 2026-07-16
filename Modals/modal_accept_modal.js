const { onAcceptModal } = require("../Utils/dashboardHandlersShared");

module.exports = {
  customID: "modal_accept_modal",
  match: (interaction) => interaction?.isModalSubmit?.() && interaction.customId === "accept_modal",
  async execute(interaction, client) {
    await onAcceptModal(interaction, client);
  },
};
