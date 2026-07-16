const { onRobloxConfirmYesSupportButton } = require("../Utils/dashboardHandlersShared");

module.exports = {
  customID: "button_roblox_confirm_yes_support",
  match: (interaction) => interaction?.isButton?.() && interaction.customId === "roblox_confirm_yes_support",
  async execute(interaction, client) {
    await onRobloxConfirmYesSupportButton(interaction, client);
  },
};
