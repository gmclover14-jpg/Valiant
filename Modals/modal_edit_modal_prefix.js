const { onEditModalPrefix } = require("../Utils/marketHandlersShared");

module.exports = {
  customID: "modal_edit_modal_prefix",
  match: (interaction) => interaction?.isModalSubmit?.() && interaction.customId?.startsWith("edit_modal_"),
  async execute(interaction, client) {
    await onEditModalPrefix(interaction, client);
  },
};
