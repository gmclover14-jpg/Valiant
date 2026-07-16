const { onConfirmEditButton } = require("../Utils/marketHandlersShared");

module.exports = {
  customID: "button_confirm_edit_prefix",
  match: (interaction) => interaction?.isButton?.() && interaction.customId?.startsWith("confirm_edit_"),
  async execute(interaction, client) {
    await onConfirmEditButton(interaction, client);
  },
};
