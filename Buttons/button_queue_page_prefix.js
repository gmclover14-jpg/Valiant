const { onQueuePageButton } = require("../Utils/marketHandlersShared");

module.exports = {
  customID: "button_queue_page_prefix",
  match: (interaction) => interaction?.isButton?.() && interaction.customId?.startsWith("queue_page_"),
  async execute(interaction, client) {
    await onQueuePageButton(interaction, client);
  },
};
