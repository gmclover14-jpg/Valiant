const { onSupportDenyModal } = require("../Utils/dashboardHandlersShared");

module.exports = {
  customID: "modal_support_deny_modal",
  match: (interaction) => interaction?.isModalSubmit?.() && interaction.customId === "support_deny_modal",
  async execute(interaction, client) {
    await onSupportDenyModal(interaction, client);
  },
};
