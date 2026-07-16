const { onViewGuidelineMenu } = require("../Utils/dashboardHandlersShared");

module.exports = {
  customID: "menu_view_the_guideline",
  match: (interaction) => (interaction?.isStringSelectMenu?.() || interaction?.isAnySelectMenu?.()) && interaction.customId === "view_the_guideline",
  async execute(interaction, client) {
    await onViewGuidelineMenu(interaction, client);
  },
};
