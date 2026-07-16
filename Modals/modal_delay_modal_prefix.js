const { onDelayModalPrefix } = require("../Utils/marketHandlersShared");

module.exports = {
  customID: "modal_delay_modal_prefix",
  match: (interaction) => interaction?.isModalSubmit?.() && interaction.customId?.startsWith("delay_modal_"),
  async execute(interaction, client) {
    await onDelayModalPrefix(interaction, client);
  },
};
