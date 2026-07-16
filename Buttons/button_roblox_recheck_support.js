const { onRobloxRecheckSupportButton } = require("../Utils/dashboardHandlersShared");

module.exports = {
  customID: "button_roblox_recheck_support",
  match: (interaction) => interaction?.isButton?.() && interaction.customId === "roblox_recheck_support",
  async execute(interaction, client) {
    await onRobloxRecheckSupportButton(interaction, client);
  },
};
