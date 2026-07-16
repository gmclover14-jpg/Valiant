const { onSpgwPingSelectMenu } = require("../Utils/marketHandlersShared");

module.exports = {
  customID: "menu_spgw_ping_select",
  match: (interaction) => (interaction?.isStringSelectMenu?.() || interaction?.isAnySelectMenu?.()) && interaction.customId === "spgw_ping_select",
  async execute(interaction, client) {
    await onSpgwPingSelectMenu(interaction, client);
  },
};
