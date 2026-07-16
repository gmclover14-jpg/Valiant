const { onDenyModalPrefix } = require("../Utils/marketHandlersShared");

module.exports = {
  customID: "modal_deny_modal_prefix",
  match: (interaction) => interaction?.isModalSubmit?.() && interaction.customId?.startsWith("deny_modal_"),
  async execute(interaction, client) {
    await onDenyModalPrefix(interaction, client);
  },
};
