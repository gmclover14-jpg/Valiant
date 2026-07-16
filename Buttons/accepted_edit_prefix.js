const { onAcceptedEditButton } = require("../Utils/marketHandlersShared");

module.exports = {
  customID: "button_accepted_edit_prefix",
  match: (interaction) => interaction?.isButton?.() && interaction.customId?.startsWith("accepted_edit_"),
  async execute(interaction, client) {
    await onAcceptedEditButton(interaction, client);
  },
};
