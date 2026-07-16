const { onCustomDonationModalButton } = require("../Utils/marketHandlersShared");

module.exports = {
  customID: "button_custom_donation_modal",
  match: (interaction) => interaction?.isButton?.() && interaction.customId === "custom_donation_modal",
  async execute(interaction, client) {
    await onCustomDonationModalButton(interaction, client);
  },
};
