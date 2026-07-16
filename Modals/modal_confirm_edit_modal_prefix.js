const { onConfirmEditModalPrefix } = require("../Utils/marketHandlersShared");

module.exports = {
  customID: "modal_confirm_edit_modal_prefix",
  match: (interaction) => interaction?.isModalSubmit?.() && interaction.customId?.startsWith("confirm_edit_modal_"),
  async execute(interaction, client) {
    await onConfirmEditModalPrefix(interaction, client);
  },
};
