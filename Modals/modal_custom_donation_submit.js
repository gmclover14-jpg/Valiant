const { onCustomDonationSubmitModal } = require("../Utils/marketHandlersShared");

module.exports = {
  customID: "modal_custom_donation_submit",
  match: (interaction) => interaction?.isModalSubmit?.() && interaction.customId === "custom_donation_submit",
  async execute(interaction, client) {
    await onCustomDonationSubmitModal(interaction, client);
  },
};
