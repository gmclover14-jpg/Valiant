const { onDenySpgwButton } = require("../Utils/marketHandlersShared");

module.exports = {
  customID: "button_deny_spgw_prefix",
  match: (interaction) => interaction?.isButton?.() && interaction.customId?.startsWith("deny_spgw_"),
  async execute(interaction, client) {
    await onDenySpgwButton(interaction, client);
  },
};
