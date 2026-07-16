const { onAcceptSpgwButton } = require("../Utils/marketHandlersShared");

module.exports = {
  customID: "button_accept_spgw_prefix",
  match: (interaction) => interaction?.isButton?.() && interaction.customId?.startsWith("accept_spgw_"),
  async execute(interaction, client) {
    await onAcceptSpgwButton(interaction, client);
  },
};
