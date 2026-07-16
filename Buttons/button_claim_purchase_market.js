const { onClaimPurchaseMarketButton } = require("../Utils/marketHandlersShared");

module.exports = {
  customID: "button_claim_purchase_market",
  match: (interaction) => interaction?.isButton?.() && interaction.customId === "claim_purchase_market",
  async execute(interaction, client) {
    await onClaimPurchaseMarketButton(interaction, client);
  },
};
