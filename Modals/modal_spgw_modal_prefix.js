const { onSpgwModalPrefix } = require("../Utils/marketHandlersShared");

module.exports = {
  customID: "modal_spgw_modal_prefix",
  match: (interaction) => interaction?.isModalSubmit?.() && interaction.customId?.startsWith("spgw_modal_"),
  async execute(interaction, client) {
    await onSpgwModalPrefix(interaction, client);
  },
};
