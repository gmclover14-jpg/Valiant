const { onRobloxConfirmYesButton } = require("../Utils/dashboardHandlersShared");

module.exports = {
  customID: "button_roblox_confirm_yes",
  match: (interaction) => interaction?.isButton?.() && interaction.customId === "roblox_confirm_yes",
  async execute(interaction, client) {
    await onRobloxConfirmYesButton(interaction, client);
  },
};
