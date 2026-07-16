const { onRobloxRecheckButton } = require("../Utils/dashboardHandlersShared");

module.exports = {
  customID: "button_roblox_recheck",
  match: (interaction) => interaction?.isButton?.() && interaction.customId === "roblox_recheck",
  async execute(interaction, client) {
    await onRobloxRecheckButton(interaction, client);
  },
};
