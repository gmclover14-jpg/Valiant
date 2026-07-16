const { onSponsorGrantPrefix } = require("../Utils/marketHandlersShared");

module.exports = {
  customID: "modal_sponsor_grant_prefix",
  match: (interaction) => interaction?.isModalSubmit?.() && interaction.customId?.startsWith("sponsor_grant_"),
  async execute(interaction, client) {
    await onSponsorGrantPrefix(interaction, client);
  },
};
