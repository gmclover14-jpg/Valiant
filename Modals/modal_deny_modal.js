const { onDenyModal } = require("../Utils/dashboardHandlersShared");

module.exports = {
  customID: "modal_deny_modal",
  match: (interaction) => interaction?.isModalSubmit?.() && interaction.customId === "deny_modal",
  async execute(interaction, client) {
    await onDenyModal(interaction, client);
  },
};
