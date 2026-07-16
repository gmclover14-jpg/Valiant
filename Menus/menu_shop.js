const { onShopMenu } = require("../Utils/marketHandlersShared");

module.exports = {
  customID: "menu_shop",
  match: (interaction) => (interaction?.isStringSelectMenu?.() || interaction?.isAnySelectMenu?.()) && interaction.customId === "shop",
  async execute(interaction, client) {
    await onShopMenu(interaction, client);
  },
};
