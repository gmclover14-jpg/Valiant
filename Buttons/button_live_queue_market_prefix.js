const { onLiveQueueMarketButton } = require("../Utils/marketHandlersShared");

module.exports = {
  customID: "button_live_queue_market_prefix",
  match: (interaction) => interaction?.isButton?.() && interaction.customId?.startsWith("live_queue_market"),
  async execute(interaction, client) {
    await onLiveQueueMarketButton(interaction, client);
  },
};
