const { onEditAdButton } = require("../Utils/marketHandlersShared");

module.exports = {
  customID: "button_edit_ad_prefix",
  match: (interaction) => interaction?.isButton?.() && interaction.customId?.startsWith("edit_ad_"),
  async execute(interaction, client) {
    await onEditAdButton(interaction, client);
  },
};
