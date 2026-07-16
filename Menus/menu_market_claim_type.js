const { onMarketClaimTypeMenu } = require("../Utils/marketHandlersShared");

module.exports = {
  customID: "menu_market_claim_type",
  match: (interaction) => (interaction?.isStringSelectMenu?.() || interaction?.isAnySelectMenu?.()) && interaction.customId === "market_claim_type",
  async execute(interaction, client) {
    await onMarketClaimTypeMenu(interaction, client);
  },
};
