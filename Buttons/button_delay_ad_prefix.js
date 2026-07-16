const { onDelayAdButton } = require("../Utils/marketHandlersShared");

module.exports = {
  customID: "button_delay_ad_prefix",
  match: (interaction) => interaction?.isButton?.() && interaction.customId?.startsWith("delay_ad_"),
  async execute(interaction, client) {
    await onDelayAdButton(interaction, client);
  },
};
