const { onSpgwFinaliseButton } = require("../Utils/marketHandlersShared");

module.exports = {
  customID: "button_spgw_finalise_prefix",
  match: (interaction) => interaction?.isButton?.() && interaction.customId?.startsWith("spgw_finalise_"),
  async execute(interaction, client) {
    await onSpgwFinaliseButton(interaction, client);
  },
};
